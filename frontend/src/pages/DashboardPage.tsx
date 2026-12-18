import { useState } from "react";
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../lib/api";
import { dateOnly, money, type AggregateCents } from "../format";
import { title, type Stage } from "../deals";
import type { TimelineEvent } from "../activities";
import { EventContent } from "../components/Timeline";
import { DealForm } from "../components/DealForm";
import { FollowUps, type FollowUp } from "../components/FollowUps";

interface Month {
  month: string;
  won_value_cents: AggregateCents;
  won_count: number;
}
interface Dashboard {
  today: string;
  metrics: {
    open_value_cents: AggregateCents;
    expected_revenue_cents: AggregateCents;
    won_this_month_cents: AggregateCents;
    won_this_month_count: number;
  };
  months: Month[];
  pipeline: { stage: Stage; count: number; value_cents: AggregateCents }[];
  follow_ups: FollowUp[];
  recent_activity: TimelineEvent[];
  recent_total: number;
}

function monthName(value: string, full = false) {
  return new Intl.DateTimeFormat("en-US", {
    month: full ? "long" : "short",
    year: full ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(value + "-01T00:00:00Z"));
}

const chartAxis = {
  stroke: "var(--chart-axis)",
  tick: { fill: "var(--chart-tick)" },
  tickLine: false,
};
const tooltipStyle = {
  backgroundColor: "var(--surface)",
  borderColor: "var(--chart-tooltip-border)",
};

function Charts({ months }: { months: Month[] }) {
  const revenue = months
    .map((row) => monthName(row.month, true) + " " + money(row.won_value_cents))
    .join(", ");
  const count = months
    .map((row) => monthName(row.month, true) + " " + row.won_count)
    .join(", ");
  return (
    <div className="dashboard-charts">
      <section>
        <div className="dashboard-panel-title">
          <h2>Revenue won</h2>
          <span>
            {monthName(months[0].month)} –{" "}
            {monthName(months[months.length - 1].month, true)}
          </span>
        </div>
        <figure aria-label={"Revenue won by month: " + revenue}>
          <ResponsiveContainer
            width="100%"
            height={194}
            initialDimension={{ width: 350, height: 194 }}
          >
            <ComposedChart
              data={months}
              margin={{ top: 12, right: 14, bottom: 0, left: 5 }}
            >
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="month"
                tickFormatter={monthNameTick}
                {...chartAxis}
              />
              <YAxis
                width={93}
                tickFormatter={moneyTick}
                {...chartAxis}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ stroke: "var(--chart-cursor)" }}
                formatter={(_value, _name, item) =>
                  money(item.payload.won_value_cents)
                }
                labelFormatter={(value) => monthName(String(value), true)}
              />
              <Area
                dataKey={revenuePlotValue}
                fill="var(--chart-area)"
                stroke="none"
                tooltipType="none"
                isAnimationActive={false}
              />
              <Line
                dataKey={revenuePlotValue}
                name="Revenue won"
                stroke="var(--chart-line)"
                strokeWidth={3}
                dot={{
                  fill: "var(--primary)",
                  stroke: "var(--surface)",
                  strokeWidth: 2,
                  r: 5,
                }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </figure>
      </section>
      <section>
        <div className="dashboard-panel-title">
          <h2>Deals won</h2>
          <span>Last six months</span>
        </div>
        <figure aria-label={"Deals won by month: " + count}>
          <ResponsiveContainer
            width="100%"
            height={140}
            initialDimension={{ width: 220, height: 140 }}
          >
            <BarChart
              data={months}
              margin={{ top: 12, right: 4, bottom: 0, left: 0 }}
            >
              <XAxis
                dataKey="month"
                tickFormatter={monthNameTick}
                {...chartAxis}
                interval={0}
              />
              <YAxis
                width={23}
                allowDecimals={false}
                {...chartAxis}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{ color: "var(--chart-bar-tooltip-ink)" }}
                cursor={{
                  fill: "var(--chart-bar-cursor)",
                  stroke: "var(--chart-cursor)",
                }}
                labelFormatter={(value) => monthName(String(value), true)}
              />
              <Bar
                dataKey="won_count"
                name="Deals won"
                fill="var(--secondary)"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </figure>
      </section>
    </div>
  );
}

const monthNameTick = (value: string) => monthName(value);
const revenuePlotValue = (month: Month) => Number(month.won_value_cents);
const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  currencyDisplay: "code",
  notation: "compact",
  maximumFractionDigits: 2,
});
const moneyTick = (cents: number) => compactUsd.format(cents / 100);

export function DashboardPage() {
  const [limit, setLimit] = useState(10);
  const [adding, setAdding] = useState(false);
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["dashboard", limit],
    queryFn: () => api<Dashboard>("/dashboard?recent_limit=" + limit),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  return (
    <>
      <div className="dashboard-context">
        <span>Workspace / Sales</span>
        {data && <time dateTime={data.today}>{dateOnly(data.today)}</time>}
      </div>
      <div className="page-heading dashboard-heading">
        <h1>Dashboard</h1>
        {data && (
          <button className="primary add-deal" onClick={() => setAdding(true)}>
            Add deal
          </button>
        )}
      </div>
      {query.isPending ? (
        <section role="status">Loading dashboard…</section>
      ) : query.error ? (
        <section role="alert">
          <h2>API unavailable</h2>
          <p>{query.error.message}</p>
          <button onClick={() => query.refetch()}>Try again</button>
        </section>
      ) : (
        data && (
          <div className="dashboard-grid">
            <div className="dashboard-analytics">
              <div className="dashboard-metrics">
                <section>
                  <h2>Open pipeline</h2>
                  <strong>{money(data.metrics.open_value_cents)}</strong>
                  <small>
                    {data.pipeline.reduce((total, row) => total + row.count, 0)}{" "}
                    open deals
                  </small>
                </section>
                <section>
                  <h2>Expected revenue</h2>
                  <strong>{money(data.metrics.expected_revenue_cents)}</strong>
                  <small>Weighted by probability</small>
                </section>
                <section>
                  <h2>Won this month</h2>
                  <strong>{money(data.metrics.won_this_month_cents)}</strong>
                  <small>
                    {data.metrics.won_this_month_count}{" "}
                    {data.metrics.won_this_month_count === 1 ? "deal" : "deals"}{" "}
                    won
                  </small>
                </section>
              </div>
              <Charts months={data.months} />
              <section>
                <div className="dashboard-panel-title">
                  <h2>Current pipeline</h2>
                  <span>Open deal value by stage</span>
                </div>
                <ul className="dashboard-stages">
                  {data.pipeline.map((row) => (
                    <li key={row.stage}>
                      <span>
                        {title(row.stage)} · {row.count}
                      </span>
                      <strong>{money(row.value_cents)}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            <div className="dashboard-work">
              <FollowUps items={data.follow_ups} today={data.today} />
              <section aria-labelledby="recent-title">
                <h2 id="recent-title">Recent activity</h2>
                {data.recent_activity.length ? (
                  <ol className="dashboard-events">
                    {data.recent_activity.map((event) => (
                      <li key={event.id}>
                        <EventContent event={event} />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>No activity yet.</p>
                )}
                {data.recent_activity.length < data.recent_total && (
                  <button
                    disabled={query.isFetching}
                    onClick={() => setLimit(limit + 10)}
                  >
                    Show more
                  </button>
                )}
              </section>
            </div>
          </div>
        )
      )}
      {adding && (
        <DealForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            void cache.invalidateQueries();
          }}
        />
      )}
    </>
  );
}
