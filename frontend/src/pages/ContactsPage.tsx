import { useState } from "react";
import { flushSync } from "react-dom";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { flexRender, type ColumnDef } from "@tanstack/react-table";
import { createRecordTable } from "../components/recordTable";
import { api, ApiError } from "../lib/api";
import type { Contact } from "../lib/contracts";
import { ContactForm } from "../components/ContactForm";
import { Timeline } from "../components/Timeline";
import { DeleteDialog } from "../components/DeleteDialog";

export function ContactsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("name");
  const [direction, setDirection] = useState("asc");
  const [edit, setEdit] = useState<Contact | null | undefined>();
  const [remove, setRemove] = useState<Contact>();
  const list = useQuery({
    queryKey: ["contacts", q, status, sort, direction],
    queryFn: () =>
      api<{ items: Contact[]; total: number }>(
        `/contacts?${new URLSearchParams({ q, sort, direction, ...(status ? { status } : {}) })}`,
      ),
    placeholderData: keepPreviousData,
    enabled: !id,
  });
  const detail = useQuery({
    queryKey: ["contacts", id],
    queryFn: () => api<{ item: Contact }>(`/contacts/${id}`),
    enabled: !!id,
  });
  const update = () => {
    void cache.invalidateQueries();
    setEdit(undefined);
    setRemove(undefined);
  };
  function toggle(field: string) {
    if (sort === field) setDirection(direction === "asc" ? "desc" : "asc");
    else {
      setSort(field);
      setDirection("asc");
    }
  }
  const headings = {
    name: "Name",
    email: "Email",
    organization_name: "Organization",
    status: "Status",
  };
  const columns: ColumnDef<Contact>[] = [
    ...Object.entries(headings).map(([field, label]) => ({
      accessorKey: field,
      header: () => (
        <button onClick={() => toggle(field)}>
          {label} {sort === field ? (direction === "asc" ? "↑" : "↓") : ""}
        </button>
      ),
      cell: ({ row }: { row: { original: Contact } }) =>
        field === "name" ? (
          <Link to={`/contacts/${row.original.id}`}>{row.original.name}</Link>
        ) : field === "organization_name" && row.original.organization_id ? (
          <Link to={`/organizations/${row.original.organization_id}`}>
            {row.original.organization_name}
          </Link>
        ) : (
          (row.original[field as keyof Contact] as string) || "—"
        ),
    })),
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="actions">
          <button onClick={() => setEdit(row.original)}>Edit</button>
          <button onClick={() => setRemove(row.original)}>Delete</button>
        </div>
      ),
    },
  ];
  const table = createRecordTable(list.data?.items ?? [], columns);
  const current = id ? detail : list;
  function renderDetail() {
    const record = detail.data?.item;
    if (!record) return null;
    return (
      <section>
        <Link to="/contacts">All contacts</Link>
        <dl>
          <dt>Added by</dt>
          <dd>{record.creator_label}</dd>
          {["email", "phone", "job_title", "status"].map((field) => (
            <div key={field}>
              <dt>{field.replace("_", " ")}</dt>
              <dd>{(record[field as keyof Contact] as string) || "—"}</dd>
            </div>
          ))}
          <dt>Organization</dt>
          <dd>
            {record.organization_id ? (
              <Link to={`/organizations/${record.organization_id}`}>
                {record.organization_name}
              </Link>
            ) : (
              "No organization"
            )}
          </dd>
        </dl>
        <div className="actions">
          <button onClick={() => setEdit(record)}>Edit contact</button>
          <button onClick={() => setRemove(record)}>Delete contact</button>
        </div>
        <h2>Deals</h2>
        {record.deals?.length ? (
          <ul>
            {record.deals.map((deal) => (
              <li key={deal.id}>
                <Link to={"/deals/" + deal.id}>{deal.name}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>No linked deals yet.</p>
        )}
        <Timeline resource="contacts" id={record.id} />
      </section>
    );
  }
  function renderList() {
    return (
      <section>
        <div className="filters">
          <label className="search">
            Search contacts
            <input
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Name, email or organization"
            />
          </label>
          <label>
            Filter by status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {["lead", "qualified", "customer"].map((value) => (
                <option key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {list.data?.total ? (
          <>
            <p>{list.data.total} contacts</p>
            <table>
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          header.column.id === sort
                            ? direction === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <div>
            <h2>{q || status ? "No matching contacts" : "No contacts yet"}</h2>
            <p>
              {q || status
                ? "Try another search or status."
                : "Add your first contact to start a conversation."}
            </p>
            <button
              onClick={() => {
                if (q || status) {
                  setQ("");
                  setStatus("");
                } else setEdit(null);
              }}
            >
              {q || status ? "Clear filters" : "Add contact"}
            </button>
          </div>
        )}
      </section>
    );
  }
  function renderContent() {
    return current.isLoading ? (
      <section role="status">Loading contacts...</section>
    ) : current.error ? (
      <section role="alert">
        <h2>
          {current.error instanceof ApiError && current.error.status === 404
            ? "Contact not found"
            : "API unavailable"}
        </h2>
        <p>{current.error.message}</p>
        <button onClick={() => current.refetch()}>Try again</button>
      </section>
    ) : id && detail.data ? (
      renderDetail()
    ) : (
      renderList()
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">People behind the business</p>
          <h1>{id ? detail.data?.item.name || "Contact" : "Contacts"}</h1>
        </div>
        {!id && (
          <button className="primary" onClick={() => setEdit(null)}>
            Add contact
          </button>
        )}
      </div>
      {renderContent()}

      {edit !== undefined && (
        <ContactForm
          item={edit || undefined}
          onClose={() => setEdit(undefined)}
          onSaved={update}
        />
      )}
      {remove && (
        <DeleteDialog
          resource="contacts"
          id={remove.id}
          name={remove.name}
          onClose={() => setRemove(undefined)}
          onDeleted={() => {
            flushSync(() => {
              if (id) navigate("/contacts");
              setRemove(undefined);
            });
            if (id)
              cache.removeQueries({ queryKey: ["contacts", id], exact: true });
            void cache.invalidateQueries();
          }}
        />
      )}
    </>
  );
}
