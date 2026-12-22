import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import "./search.css";

type Resource = "organizations" | "contacts" | "deals";
type Result = { name: string; resource: Resource; id: string };
const labels = {
  organizations: "Organization",
  contacts: "Contact",
  deals: "Deal",
};
const pathFor = ({ resource, id }: Result) =>
  `/${resource}/${encodeURIComponent(id)}`;

export function WorkspaceSearch() {
  const [text, setText] = useState("");
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const term = text.trim();
  const expanded = open && Boolean(term);
  const query = useQuery({
    queryKey: ["workspace-search", term],
    queryFn: ({ signal }) =>
      api<{ items: Result[] }>(
        `/search?q=${encodeURIComponent(term)}`,
        "GET",
        undefined,
        signal,
      ),
    enabled: expanded,
  });
  const items = query.data?.items ?? [];
  const activeId = expanded && items[active] ? `${id}-${active}` : undefined;

  useLayoutEffect(() => {
    const panel = popup.current;
    const option = activeId && document.getElementById(activeId);
    if (!panel || !option) return;

    // Keep keyboard selection visible without scrolling the surrounding page.
    const panelBounds = panel.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    if (optionBounds.bottom > panelBounds.bottom) {
      panel.scrollTop += optionBounds.bottom - panelBounds.bottom;
    } else if (optionBounds.top < panelBounds.top) {
      panel.scrollTop -= panelBounds.top - optionBounds.top;
    }
  }, [activeId]);

  function choose() {
    setOpen(false);
    setText("");
    setActive(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      if (items.length)
        setActive(
          active < 0 && step < 0
            ? items.length - 1
            : (active + step + items.length) % items.length,
        );
    }
    if (event.key === "Enter" && expanded && items[active]) {
      event.preventDefault();
      navigate(pathFor(items[active]));
      choose();
    }
  }

  return (
    <div
      className="workspace-search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search records"
        aria-autocomplete="list"
        aria-controls={id}
        aria-expanded={expanded}
        aria-activedescendant={activeId}
        placeholder="Search records"
        maxLength={256}
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
      />
      {expanded && (
        <div className="workspace-search-results" ref={popup}>
          {query.isPending && <p role="status">Searching…</p>}
          {query.isError && (
            <p role="alert">Search is unavailable. Try again.</p>
          )}
          {query.isSuccess && !items.length && (
            <p role="status">No records found</p>
          )}
          <div id={id} role="listbox" aria-label="Search results">
            {items.map((item, index) => (
              <Link
                id={`${id}-${index}`}
                key={item.resource + item.id}
                role="option"
                aria-label={`${item.name} ${labels[item.resource]}`}
                aria-selected={index === active}
                tabIndex={-1}
                to={pathFor(item)}
                onClick={() => {
                  choose();
                  input.current?.focus();
                }}
              >
                <span>{item.name}</span>
                <small>{labels[item.resource]}</small>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
