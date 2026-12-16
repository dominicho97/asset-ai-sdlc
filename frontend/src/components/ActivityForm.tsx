import { useRef, useState } from "react";
import { useDialog } from "./useDialog";
import { api, ApiError } from "../lib/api";
import type { Activity, ActivityType } from "../activities";

function localInput(value: string) {
  const local = new Date(value);
  return new Date(local.getTime() - local.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function activityDefaults(activity?: Activity) {
  return {
    type: activity?.type ?? "note",
    desc: activity?.description ?? "",
    occurred: activity ? localInput(activity.occurred_at) : "",
    due: activity?.follow_up_date ?? "",
  };
}

type ActivityValues = ReturnType<typeof activityDefaults>;

function activityChanged(initial: ActivityValues, current: ActivityValues) {
  return (
    initial.type !== current.type ||
    initial.desc !== current.desc ||
    initial.occurred !== current.occurred ||
    initial.due !== current.due
  );
}

export function ActivityForm({
  activity,
  resource,
  id,
  onClose,
  onSaved,
}: {
  activity?: Activity;
  resource: "contacts" | "deals";
  id: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useDialog();
  const pending = useRef(false);
  const initial = activityDefaults(activity);
  const [type, setType] = useState(initial.type);
  const [desc, setDesc] = useState(initial.desc);
  const [occurred, setOccurred] = useState(initial.occurred);
  const [due, setDue] = useState(initial.due);
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const [discard, setDiscard] = useState(false);
  const dirty = activityChanged(initial, { type, desc, occurred, due });
  function close() {
    if (pending.current) return;
    if (dirty) setDiscard(true);
    else onClose();
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    if (!desc.trim()) {
      setError(
        new ApiError(422, "Check the highlighted fields", {
          description: "Enter a description",
        }),
      );
      return;
    }
    setError(undefined);
    setBusy(true);
    pending.current = true;
    try {
      await api(
        activity ? "/activities/" + activity.id : "/activities",
        activity ? "PATCH" : "POST",
        {
          type,
          description: desc,
          follow_up_date: due || null,
          ...(occurred &&
          (!activity || occurred !== localInput(activity.occurred_at))
            ? { occurred_at: new Date(occurred).toISOString() }
            : {}),
          ...(!activity
            ? { [resource === "deals" ? "deal_id" : "contact_id"]: id }
            : {}),
        },
      );
      onSaved();
    } catch (failure) {
      setError(failure as ApiError);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const fieldError = (key: string) =>
    error?.fields[key] && (
      <p className="field-error" id={"activity-error-" + key}>
        {error.fields[key]}
      </p>
    );
  const attributes = (key: string) => ({
    "aria-invalid": !!error?.fields[key],
    "aria-describedby": error?.fields[key]
      ? "activity-error-" + key
      : undefined,
  });
  return (
    <dialog
      ref={dialog}
      aria-labelledby="activity-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <form onSubmit={submit}>
        <h2 id="activity-title">
          {activity ? "Edit activity" : "Log activity"}
        </h2>
        <label htmlFor="activity-type">Activity type</label>
        <select
          id="activity-type"
          {...attributes("type")}
          value={type}
          onChange={(event) => setType(event.target.value as ActivityType)}
        >
          <option value="note">Note</option>
          <option value="call">Call</option>
          <option value="email">Email</option>
        </select>
        {fieldError("type")}
        <label htmlFor="activity-description">Description (required)</label>
        <textarea
          id="activity-description"
          data-initial-focus
          {...attributes("description")}
          required
          value={desc}
          onChange={(event) => setDesc(event.target.value)}
        />
        {fieldError("description")}
        <label htmlFor="activity-time">Occurred at</label>
        <input
          id="activity-time"
          {...attributes("occurred_at")}
          type="datetime-local"
          required={!!activity}
          value={occurred}
          onChange={(event) => setOccurred(event.target.value)}
        />
        {fieldError("occurred_at")}
        <label htmlFor="activity-due">Follow-up date</label>
        <input
          id="activity-due"
          {...attributes("follow_up_date")}
          type="date"
          value={due}
          onChange={(event) => setDue(event.target.value)}
        />
        {fieldError("follow_up_date")}
        {error && <p role="alert">{error.message}</p>}
        {discard ? (
          <footer>
            <p>Discard unsaved changes?</p>
            <button type="button" onClick={() => setDiscard(false)}>
              Keep editing
            </button>
            <button type="button" onClick={onClose}>
              Discard changes
            </button>
          </footer>
        ) : (
          <footer>
            <button type="button" onClick={close} disabled={busy}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save activity"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
