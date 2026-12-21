import { useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, ApiError } from "../lib/api";
import { dateOnly, money, percent } from "../format";
import { title, type Deal } from "../deals";
import { DealForm } from "../components/DealForm";
import { DeleteDialog } from "../components/DeleteDialog";
import { Timeline } from "../components/Timeline";

const columns = [
  ["name", "Name"],
  ["organization_name", "Organization"],
  ["main_contact_name", "Main contact"],
  ["stage", "Stage"],
  ["value_cents", "Value"],
  ["probability", "Probability"],
  ["expected_close_date", "Expected close"],
] as const;

export function DealsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<string>("name");
  const [direction, setDirection] = useState("asc");
  const [edit, setEdit] = useState<Deal | null | undefined>();
  const [remove, setRemove] = useState<Deal>();
  const list = useQuery({
    queryKey: ["deals", q, sort, direction],
    queryFn: () =>
      api<{ items: Deal[]; total: number }>(
        "/deals?" + new URLSearchParams({ q, sort, direction }),
      ),
    placeholderData: keepPreviousData,
    enabled: !id,
  });
  const detail = useQuery({
    queryKey: ["deals", id],
    queryFn: () => api<{ item: Deal }>("/deals/" + id),
    enabled: !!id,
  });
  const current = id ? detail : list;
  const item = detail.data?.item;
  function toggle(field: string) {
    setDirection(sort === field && direction === "asc" ? "desc" : "asc");
    setSort(field);
  }
  const organization = (deal: Deal) => (
    <Link to={"/organizations/" + deal.organization_id}>
      {deal.organization_name}
    </Link>
  );
  const contact = (deal: Deal) => (
    <Link to={"/contacts/" + deal.main_contact_id}>
      {deal.main_contact_name}
    </Link>
  );
  const stage = (deal: Deal) => (
    <>
      {title(deal.stage)}{" "}
      {deal.late && <strong className="late-label">Late</strong>}
    </>
  );
  function renderDetail() {
    if (!item) return null;
    return (
      <section>
        <Link to="/deals">All deals</Link>
        <dl>
          <dt>Added by</dt>
          <dd>{item.creator_label}</dd>
          <dt>Organization</dt>
          <dd>{organization(item)}</dd>
          <dt>Main contact</dt>
          <dd>{contact(item)}</dd>
          <dt>Stage</dt>
          <dd>{stage(item)}</dd>
          <dt>Value</dt>
          <dd>{money(item.value_cents)}</dd>
          <dt>Probability</dt>
          <dd>{percent(item.probability)}</dd>
          <dt>Expected close date</dt>
          <dd>{dateOnly(item.expected_close_date)}</dd>
          <dt>Actual close date</dt>
          <dd>{dateOnly(item.actual_close_date)}</dd>
        </dl>
        <div className="actions">
          <button onClick={() => setEdit(item)}>Edit deal</button>
          <button onClick={() => setRemove(item)}>Delete deal</button>
        </div>
        <Timeline resource="deals" id={item.id} />
      </section>
    );
  }
  function renderList() {
    return (
      <section>
        <label className="search">
          Search deals
          <input
            type="search"
            value={q}
            placeholder="Name, organization or main contact"
            onChange={(event) => setQ(event.target.value)}
          />
        </label>
        {list.data?.total ? (
          <table>
            <thead>
              <tr>
                {columns.map(([key, label]) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={
                      sort === key
                        ? direction === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    <button onClick={() => toggle(key)}>{label}</button>
                  </th>
                ))}
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((deal) => (
                <tr key={deal.id}>
                  <td>
                    <Link to={"/deals/" + deal.id}>{deal.name}</Link>
                  </td>
                  <td>{organization(deal)}</td>
                  <td>{contact(deal)}</td>
                  <td>{stage(deal)}</td>
                  <td>{money(deal.value_cents)}</td>
                  <td>{percent(deal.probability)}</td>
                  <td>{dateOnly(deal.expected_close_date)}</td>
                  <td>
                    <div className="actions">
                      <button onClick={() => setEdit(deal)}>Edit</button>
                      <button onClick={() => setRemove(deal)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <>
            <h2>{q ? "No matching deals" : "No deals yet"}</h2>
            <button onClick={() => (q ? setQ("") : setEdit(null))}>
              {q ? "Clear search" : "Add deal"}
            </button>
          </>
        )}
      </section>
    );
  }
  function renderContent() {
    return current.isLoading ? (
      <section role="status">Loading deals…</section>
    ) : current.error ? (
      <section role="alert">
        <h2>
          {current.error instanceof ApiError && current.error.status === 404
            ? "Deal not found"
            : "API unavailable"}
        </h2>
        <p>{current.error.message}</p>
        <button onClick={() => current.refetch()}>Try again</button>
      </section>
    ) : id && item ? (
      renderDetail()
    ) : (
      renderList()
    );
  }
  return (
    <>
      <div className="page-heading">
        <h1>{id ? (item?.name ?? "Deal") : "Deals"}</h1>
        {!id && (
          <button className="primary" onClick={() => setEdit(null)}>
            Add deal
          </button>
        )}
      </div>
      {renderContent()}

      {edit !== undefined && (
        <DealForm
          item={edit ?? undefined}
          onClose={() => setEdit(undefined)}
          onSaved={() => {
            setEdit(undefined);
            void cache.invalidateQueries();
          }}
        />
      )}
      {remove && (
        <DeleteDialog
          resource="deals"
          id={remove.id}
          name={remove.name}
          onClose={() => setRemove(undefined)}
          onDeleted={() => {
            flushSync(() => {
              if (id) navigate("/deals");
              setRemove(undefined);
            });
            if (id) cache.removeQueries({ queryKey: ["deals", id] });
            void cache.invalidateQueries();
          }}
        />
      )}
    </>
  );
}
