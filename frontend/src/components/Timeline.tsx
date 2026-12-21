import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { title } from "../deals";
import { dateOnly } from "../format";
import type { Activity, TimelineEvent } from "../activities";
import { ActivityForm } from "./ActivityForm";
import { DeleteDialog } from "./DeleteDialog";

export function EventContent({ event }: { event: TimelineEvent }) {
  return (
    <>
      <strong>
        {event.kind === "stage" ? "Stage change" : title(event.type)}
      </strong>
      <p>
        {event.kind === "stage"
          ? title(event.from_stage) + " to " + title(event.to_stage)
          : event.description}
      </p>
      {event.kind === "activity" && event.creator_label && (
        <p>Added by {event.creator_label}</p>
      )}
      <Link
        to={"/" + event.source.resource + "/" + event.source.id + "#timeline"}
      >
        {event.source.name}
      </Link>
      {" · "}
      <time dateTime={event.occurred_at}>
        {new Date(event.occurred_at).toLocaleString()}
      </time>
    </>
  );
}

export function Timeline({
  resource,
  id,
}: {
  resource: "contacts" | "deals";
  id: string;
}) {
  const cache = useQueryClient();
  const { hash } = useLocation();
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hash === "#timeline") container.current?.scrollIntoView();
  }, [hash, id]);
  const [edit, setEdit] = useState<Activity | null | undefined>();
  const [remove, setRemove] = useState<Activity>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const pending = useRef(false);
  const query = useQuery({
    queryKey: [resource, id, "timeline"],
    queryFn: () =>
      api<{ items: TimelineEvent[] }>("/" + resource + "/" + id + "/timeline"),
  });
  async function toggle(event: Activity) {
    if (pending.current) return;
    pending.current = true;
    setBusy(event.id);
    setError(undefined);
    try {
      await api("/activities/" + event.id, "PATCH", {
        completed: !event.completed_at,
      });
      await cache.invalidateQueries();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      pending.current = false;
      setBusy(undefined);
    }
  }
  return (
    <div ref={container} id="timeline">
      <div className="page-heading">
        <h2>Timeline</h2>
        <button onClick={() => setEdit(null)}>Log activity</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {query.isPending ? (
        <p role="status">Loading timeline…</p>
      ) : query.error ? (
        <p role="alert">
          {query.error.message}{" "}
          <button onClick={() => query.refetch()}>Try again</button>
        </p>
      ) : query.data.items.length === 0 ? (
        <p>No events yet.</p>
      ) : (
        <ol className="timeline">
          {query.data.items.map((event) => (
            <li key={event.id}>
              <EventContent event={event} />
              {event.kind === "activity" && (
                <>
                  {event.follow_up_date && (
                    <p>
                      Follow-up {dateOnly(event.follow_up_date)}
                      {event.completed_at ? " · Completed" : ""}
                    </p>
                  )}
                  <div className="actions">
                    {event.follow_up_date && (
                      <button disabled={!!busy} onClick={() => toggle(event)}>
                        {busy === event.id
                          ? "Saving…"
                          : event.completed_at
                            ? "Reopen follow-up"
                            : "Complete follow-up"}
                      </button>
                    )}
                    <button onClick={() => setEdit(event)}>
                      Edit activity
                    </button>
                    <button onClick={() => setRemove(event)}>
                      Delete activity
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
      )}
      {edit !== undefined && (
        <ActivityForm
          activity={edit ?? undefined}
          resource={resource}
          id={id}
          onClose={() => setEdit(undefined)}
          onSaved={() => {
            setEdit(undefined);
            void cache.invalidateQueries();
          }}
        />
      )}
      {remove && (
        <DeleteDialog
          resource="activities"
          id={remove.id}
          name={remove.description}
          onClose={() => setRemove(undefined)}
          onDeleted={() => {
            setRemove(undefined);
            void cache.invalidateQueries();
          }}
        />
      )}
    </div>
  );
}
