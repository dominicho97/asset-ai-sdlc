import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDialog } from "./useDialog";
import { api, ApiError } from "../lib/api";
import type { Contact, Organization } from "../lib/contracts";

export function ContactForm({
  item,
  onClose,
  onSaved,
}: {
  item?: Contact;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useDialog();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [values, setValues] = useState(() => ({
    name: item?.name || "",
    email: item?.email || "",
    phone: item?.phone || "",
    job_title: item?.job_title || "",
    organization_id: item?.organization_id || "",
    status: item?.status || "lead",
  }));
  const organizations = useQuery({
    queryKey: ["organizations", "selectors"],
    queryFn: () => api<{ items: Organization[] }>("/organizations"),
  });
  const change = (field: keyof typeof values, value: string) => {
    setDirty(true);
    setValues({ ...values, [field]: value });
  };
  const close = () => {
    if (busy) return;
    if (dirty) setDiscard(true);
    else onClose();
  };
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      aria-labelledby="contact-form-title"
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (pending.current) return;
          if (!values.name.trim()) {
            setError(
              new ApiError(422, "Check the highlighted fields", {
                name: "Enter a name",
              }),
            );
            return;
          }
          pending.current = true;
          setBusy(true);
          setError(undefined);
          try {
            await api(
              `/contacts${item ? `/${item.id}` : ""}`,
              item ? "PATCH" : "POST",
              values,
            );
            onSaved();
          } catch (failure) {
            setError(failure as ApiError);
          } finally {
            pending.current = false;
            setBusy(false);
          }
        }}
      >
        <h2 id="contact-form-title">{item ? "Edit contact" : "Add contact"}</h2>
        {(["name", "email", "phone", "job_title"] as const).map((field) => (
          <div key={field}>
            <label htmlFor={`contact-${field}`}>
              {
                {
                  name: "Name (required)",
                  email: "Email",
                  phone: "Phone",
                  job_title: "Job title",
                }[field]
              }
            </label>
            <input
              id={`contact-${field}`}
              required={field === "name"}
              data-initial-focus={field === "name" ? "" : undefined}
              type={field === "email" ? "email" : "text"}
              value={values[field]}
              aria-invalid={Boolean(error?.fields[field])}
              aria-describedby={
                error?.fields[field] ? `contact-${field}-error` : undefined
              }
              onChange={(event) => change(field, event.target.value)}
            />
            {error?.fields[field] && (
              <p className="field-error" id={`contact-${field}-error`}>
                {error.fields[field]}
              </p>
            )}
          </div>
        ))}
        <label htmlFor="contact-status">Status</label>
        <select
          id="contact-status"
          value={values.status}
          onChange={(event) => change("status", event.target.value)}
        >
          {["lead", "qualified", "customer"].map((value) => (
            <option key={value} value={value}>
              {value[0].toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
        <label htmlFor="contact-organization">Organization</label>
        <select
          id="contact-organization"
          value={values.organization_id}
          disabled={organizations.isPending || !!organizations.error}
          onChange={(event) => change("organization_id", event.target.value)}
        >
          <option value="">No organization</option>
          {organizations.data?.items.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </select>
        {error?.fields.organization_id && (
          <p className="field-error">{error.fields.organization_id}</p>
        )}
        {organizations.error && (
          <p role="alert">
            Could not load organizations.{" "}
            <button type="button" onClick={() => organizations.refetch()}>
              Try again
            </button>
          </p>
        )}
        {error && <p role="alert">{error.message}</p>}
        {discard ? (
          <div>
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
            <button type="button" onClick={close} disabled={busy}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Saving..." : "Save contact"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
