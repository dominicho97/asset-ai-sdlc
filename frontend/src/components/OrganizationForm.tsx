import { useDialog } from "./useDialog";
import { useRef, useState } from "react";
import { api, ApiError } from "../lib/api";
import type { Organization } from "../lib/contracts";
export function OrganizationForm({
  item,
  onClose,
  onSaved,
}: {
  item?: Organization;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useDialog();
  const [values, setValues] = useState({
    name: item?.name || "",
    website: item?.website || "",
    industry: item?.industry || "",
    notes: item?.notes || "",
  });
  const [error, setError] = useState<ApiError>();
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  function dismiss() {
    if (saving) return;
    if (dirty) setDiscard(true);
    else onClose();
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      aria-labelledby="form-title"
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy.current) return;
          if (!values.name.trim()) {
            setError(
              new ApiError(422, "Check the highlighted fields", {
                name: "Enter a name",
              }),
            );
            return;
          }
          if (values.website && !/^https?:\/\/[^/\s]+/.test(values.website)) {
            setError(
              new ApiError(422, "Check the highlighted fields", {
                website: "Enter an HTTP or HTTPS website",
              }),
            );
            return;
          }
          busy.current = true;
          setSaving(true);
          setError(undefined);
          try {
            await api(
              `/organizations${item ? `/${item.id}` : ""}`,
              item ? "PATCH" : "POST",
              values,
            );
            onSaved();
          } catch (failure) {
            setError(failure as ApiError);
          } finally {
            busy.current = false;
            setSaving(false);
          }
        }}
      >
        <h2 id="form-title">
          {item ? "Edit organization" : "Add organization"}
        </h2>
        {(["name", "website", "industry", "notes"] as const).map((field) => (
          <label key={field}>
            <span id={`${field}-label`}>
              {field[0].toUpperCase() + field.slice(1)}
              {field === "name" ? " (required)" : ""}
            </span>
            <input
              aria-labelledby={field + "-label"}
              data-initial-focus={field === "name" ? "" : undefined}
              required={field === "name"}
              type={field === "website" ? "url" : "text"}
              value={values[field]}
              aria-invalid={Boolean(error?.fields[field])}
              aria-describedby={
                error?.fields[field] ? `${field}-error` : undefined
              }
              onChange={(event) => {
                setDirty(true);
                setValues({ ...values, [field]: event.target.value });
              }}
            />
            {error?.fields[field] && (
              <span className="field-error" id={`${field}-error`}>
                {error.fields[field]}
              </span>
            )}
          </label>
        ))}
        {error && <p role="alert">{error.message}</p>}
        {discard ? (
          <div role="alert">
            <p>Discard unsaved changes?</p>
            <button type="button" onClick={() => setDiscard(false)}>
              Keep editing
            </button>
            <button type="button" onClick={onClose}>
              Discard changes
            </button>
          </div>
        ) : (
          <footer>
            <button type="button" onClick={dismiss} disabled={saving}>
              Cancel
            </button>
            <button className="primary" disabled={saving}>
              {saving ? "Saving…" : "Save organization"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
