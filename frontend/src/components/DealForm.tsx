import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDialog } from "./useDialog";
import { api, ApiError } from "../lib/api";
import { moneyInput } from "../format";
import {
  closed,
  defaults,
  stages,
  title,
  type Deal,
  type Stage,
  type Summary,
} from "../deals";

function dealIdentity(item?: Deal) {
  return {
    name: item?.name ?? "",
    organization_id: item?.organization_id ?? "",
    main_contact_id: item?.main_contact_id ?? "",
  };
}

export function DealForm({
  item,
  initialStage = "new",
  onClose,
  onSaved,
}: {
  item?: Deal;
  initialStage?: Stage;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useDialog();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState<ApiError>();
  const [form, setForm] = useState(() => ({
    ...dealIdentity(item),
    stage: item?.stage ?? initialStage,
    value_cents: item ? moneyInput(item.value_cents) : "",
    probability: String(item?.probability ?? defaults[initialStage]),
    expected_close_date: item?.expected_close_date ?? "",
    actual_close_date: item?.actual_close_date ?? "",
  }));
  const organizations = useQuery({
    queryKey: ["organizations", "selectors"],
    queryFn: () => api<{ items: Summary[] }>("/organizations"),
  });
  const contacts = useQuery({
    queryKey: ["contacts", "selectors"],
    queryFn: () => api<{ items: Summary[] }>("/contacts"),
  });
  const stageChanged = !!item && item.stage !== form.stage;
  type Field = keyof typeof form;
  function change(field: Field, value: string) {
    setDirty(true);
    setForm((previous) =>
      field === "stage"
        ? {
            ...previous,
            stage: value as Stage,
            probability: String(
              value === item?.stage
                ? item.probability
                : defaults[value as Stage],
            ),
            actual_close_date:
              value === item?.stage ? (item.actual_close_date ?? "") : "",
          }
        : { ...previous, [field]: value },
    );
  }
  function close() {
    if (pending.current) return;
    if (dirty) setDiscard(true);
    else onClose();
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    const value = form.value_cents.trim();
    const [whole, fraction = ""] = value.split(".");
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    const probability = Number(form.probability);
    const fields: Record<string, string> = {};
    if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(cents))
      fields.value_cents = "Enter a USD amount with up to two decimal places";
    if (!/^\d+$/.test(form.probability) || probability > 100)
      fields.probability = "Enter a whole number from 0 to 100";
    if (!form.name.trim()) fields.name = "Enter a name";
    if (Object.keys(fields).length) {
      setError(new ApiError(422, "Check the highlighted fields", fields));
      return;
    }
    const { actual_close_date, ...values } = form;
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await api(
        item ? "/deals/" + item.id : "/deals",
        item ? "PATCH" : "POST",
        {
          ...values,
          value_cents: cents,
          probability,
          ...(closed(form.stage) && actual_close_date
            ? { actual_close_date }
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
  function field(
    field: Field,
    label: string,
    render: (props: {
      id: string;
      "aria-invalid": boolean;
      "aria-describedby"?: string;
    }) => React.ReactNode,
  ) {
    const id = "deal-" + field;
    const message = error?.fields[field];
    return (
      <div>
        <label htmlFor={id}>{label}</label>
        {render({
          id,
          "aria-invalid": !!message,
          "aria-describedby": message ? id + "-error" : undefined,
        })}
        {message && (
          <p className="field-error" id={id + "-error"}>
            {message}
          </p>
        )}
      </div>
    );
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="deal-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <form className="deal-form" onSubmit={submit}>
        <h2 id="deal-title">{item ? "Edit deal" : "Add deal"}</h2>
        {field("name", "Name (required)", (props) => (
          <input
            {...props}
            data-initial-focus
            required
            value={form.name}
            onChange={(event) => change("name", event.target.value)}
          />
        ))}
        {(
          [
            [organizations, "organization_id", "Organization"],
            [contacts, "main_contact_id", "Main contact"],
          ] as const
        ).map(([query, key, label]) => (
          <div key={key}>
            {field(key, label + " (required)", (props) => (
              <select
                {...props}
                required
                value={form[key]}
                disabled={!query.data || !!query.error}
                onChange={(event) => change(key, event.target.value)}
              >
                <option value="">Select {label.toLowerCase()}</option>
                {query.data?.items.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            ))}
            {query.error && (
              <p role="alert">
                Could not load choices.{" "}
                <button type="button" onClick={() => query.refetch()}>
                  Try again
                </button>
              </p>
            )}
          </div>
        ))}
        {field("value_cents", "Value (USD)", (props) => (
          <input
            {...props}
            inputMode="decimal"
            required
            value={form.value_cents}
            onChange={(event) => change("value_cents", event.target.value)}
          />
        ))}
        {field("stage", "Stage", (props) => (
          <select
            {...props}
            value={form.stage}
            onChange={(event) => change("stage", event.target.value)}
          >
            {stages.map((stage) => (
              <option key={stage} value={stage}>
                {title(stage)}
              </option>
            ))}
          </select>
        ))}
        {field("probability", "Probability (%)", (props) => (
          <input
            {...props}
            required
            inputMode="numeric"
            disabled={stageChanged}
            value={form.probability}
            onChange={(event) => change("probability", event.target.value)}
          />
        ))}
        {stageChanged && (
          <p>
            The new stage sets the probability. Save the stage change before
            entering a manual probability.
          </p>
        )}
        {field("expected_close_date", "Expected close date", (props) => (
          <input
            {...props}
            required
            type="date"
            value={form.expected_close_date}
            onChange={(event) =>
              change("expected_close_date", event.target.value)
            }
          />
        ))}
        {closed(form.stage) &&
          field("actual_close_date", "Actual close date", (props) => (
            <input
              {...props}
              required={!!item && !stageChanged}
              type="date"
              value={form.actual_close_date}
              onChange={(event) =>
                change("actual_close_date", event.target.value)
              }
            />
          ))}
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
            <button type="button" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={
                busy ||
                !organizations.data ||
                !contacts.data ||
                !!organizations.error ||
                !!contacts.error
              }
            >
              {busy ? "Saving…" : "Save deal"}
            </button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
