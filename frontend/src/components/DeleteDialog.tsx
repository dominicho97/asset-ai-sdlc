import { useDialog } from "./useDialog";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../lib/api";
export function DeleteDialog({
  resource,
  id,
  name,
  onClose,
  onDeleted,
}: {
  resource: string;
  id: string;
  name: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const dialog = useDialog();
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      aria-labelledby="delete-title"
    >
      <h2 id="delete-title">Delete {name}?</h2>
      <p>
        {resource === "deals"
          ? "This also deletes its activities, follow-ups and stage history."
          : resource === "activities"
            ? "This also deletes its follow-up."
            : "This permanently deletes the record. Linked records may block deletion."}
      </p>
      {error && (
        <div role="alert">
          <p>{error.message}</p>
          {error.dependencies.map((link) => (
            <p key={link.record_id ?? link.id}>
              <Link
                to={`/${link.resource}/${link.id}${link.anchor ? `#${link.anchor}` : ""}`}
                onClick={onClose}
              >
                {link.name}
              </Link>
            </p>
          ))}
        </div>
      )}
      <footer>
        <button data-initial-focus onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button
          className="danger"
          disabled={busy}
          onClick={async () => {
            if (pending.current) return;
            pending.current = true;
            setBusy(true);
            try {
              await api(`/${resource}/${id}`, "DELETE");
              onDeleted();
            } catch (failure) {
              setError(failure as ApiError);
            } finally {
              setBusy(false);
              pending.current = false;
            }
          }}
        >
          {busy ? "Deleting…" : "Delete"}
        </button>
      </footer>
    </dialog>
  );
}
