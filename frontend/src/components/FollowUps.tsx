import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Activity } from "../activities";
import { dateOnly } from "../format";

export type FollowUp = Activity & { overdue: boolean };

export function FollowUps({
  items,
  today,
}: {
  items: FollowUp[];
  today: string;
}) {
  const cache = useQueryClient();
  const pending = useRef(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  async function complete(item: FollowUp) {
    if (pending.current) return;
    pending.current = true;
    setBusy(item.id);
    setError(undefined);
    try {
      await api("/activities/" + item.id, "PATCH", { completed: true });
      await cache.invalidateQueries();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      pending.current = false;
      setBusy(undefined);
    }
  }
  return (
    <section className="dashboard-followups" aria-labelledby="followups-title">
      <h2 id="followups-title">Follow-ups</h2>
      {items.length > 0 && (
        <p className="followups-summary">
          {items.length} {items.length === 1 ? "follow-up" : "follow-ups"} to do
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {items.length ? (
        <ul className="followups" aria-label="Outstanding follow-ups">
          {items.map((item) => (
            <li key={item.id}>
              <button
                className="complete-task"
                aria-label={"Complete " + item.description}
                disabled={!!busy}
                onClick={() => complete(item)}
              >
                {busy === item.id ? "…" : null}
              </button>
              <div>
                <strong>{item.description}</strong>
                <Link
                  to={
                    "/" +
                    item.source.resource +
                    "/" +
                    item.source.id +
                    "#timeline"
                  }
                >
                  {item.source.name}
                </Link>
                <span className={item.overdue ? "late-label" : undefined}>
                  {item.overdue
                    ? "Overdue · "
                    : item.follow_up_date === today
                      ? ""
                      : "Upcoming · "}
                  {item.follow_up_date === today
                    ? "Today"
                    : dateOnly(item.follow_up_date)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No outstanding follow-ups.</p>
      )}
    </section>
  );
}
