import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { Timeline } from "../components/Timeline";
import type { Activity, StageEvent } from "../activities";
import { ActivityForm } from "../components/ActivityForm";
import { DealForm } from "../components/DealForm";
import { ContactsPage } from "./ContactsPage";
import { DealsPage } from "./DealsPage";
import { OrganizationsPage } from "./OrganizationsPage";
import { PipelinePage, preview, type Board } from "./PipelinePage";
import { stages, type Deal } from "../deals";

const organization = {
  id: "org",
  name: "Acme",
  website: "https://example.test",
  industry: "Retail",
  notes: null,
};
const contact = {
  id: "contact",
  name: "Jo Smith",
  organization_id: organization.id,
  organization_name: organization.name,
  email: null,
  phone: null,
  job_title: null,
  status: "qualified",
};
const deal: Deal = {
  id: "deal",
  name: "Expansion",
  organization_id: organization.id,
  organization_name: organization.name,
  main_contact_id: contact.id,
  main_contact_name: contact.name,
  stage: "new",
  value_cents: 50000,
  probability: 10,
  expected_close_date: "2030-01-01",
  actual_close_date: null,
  position: 0,
  late: true,
};

const records = [
  {
    path: "organizations",
    title: "Organizations",
    singular: "organization",
    Page: OrganizationsPage,
    item: { ...organization, contacts: [contact], deals: [deal] },
  },
  {
    path: "contacts",
    title: "Contacts",
    singular: "contact",
    Page: ContactsPage,
    item: { ...contact, deals: [deal] },
  },
  {
    path: "deals",
    title: "Deals",
    singular: "deal",
    Page: DealsPage,
    item: deal,
  },
];

function mount(view: React.ReactNode, path = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{view}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function mockApi(handler: (url: URL, init?: RequestInit) => Response) {
  const fetch = vi.fn(async (input: string, init?: RequestInit) =>
    handler(new URL(input, "http://localhost"), init),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const empty = () => Response.json({ items: [], total: 0 });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mountRecordList({ path, Page, item }: (typeof records)[number]) {
  const fetch = mockApi((url) => {
    if (url.pathname === "/api/" + path && !url.searchParams.get("q"))
      return Response.json({ items: [item], total: 1 });
    return empty();
  });
  mount(<Page />);
  return fetch;
}

test.each(records)("$title list sorts by name", async (record) => {
  const fetch = mountRecordList(record);
  const { title, item } = record;
  expect(screen.getByRole("heading", { name: title })).toBeVisible();
  expect(await screen.findByRole("link", { name: item.name })).toBeVisible();
  click(/^Name/);
  await waitFor(() =>
    expect(
      fetch.mock.calls.some(([url]) => url.includes("direction=desc")),
    ).toBe(true),
  );
});

test.each(records)(
  "$title list searches and clears the query",
  async (record) => {
    mountRecordList(record);
    await screen.findByRole("link", { name: record.item.name });
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "absent" },
    });
    expect(await screen.findByText(/No matching/)).toBeVisible();
    click(/Clear/);
    expect(
      await screen.findByRole("link", { name: record.item.name }),
    ).toBeVisible();
  },
);

test.each(records)(
  "$title list opens add and edit dialogs",
  async ({ path, singular, Page, item }) => {
    mockApi((url) =>
      url.pathname === "/api/" + path
        ? Response.json({ items: [item], total: 1 })
        : empty(),
    );
    mount(<Page />);
    expect(await screen.findByRole("link", { name: item.name })).toBeVisible();
    click("Edit");
    expect(screen.getByRole("dialog")).toHaveTextContent("Edit " + singular);
    click("Cancel");
    click("Add " + singular);
    expect(screen.getByRole("dialog")).toHaveTextContent("Add " + singular);
  },
);

test.each(records)(
  "$title detail confirms deletion and returns to the list",
  async ({ path, singular, Page, item }) => {
    const fetch = mockApi((url, init) => {
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      if (url.pathname.endsWith("/" + item.id)) return Response.json({ item });
      return empty();
    });
    mount(
      <Routes>
        <Route path={path} element={<Page />} />
        <Route path={path + "/:id"} element={<Page />} />
      </Routes>,
      "/" + path + "/" + item.id,
    );
    expect(
      await screen.findByRole("heading", { name: item.name, level: 1 }),
    ).toBeVisible();
    click("Delete " + singular);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Delete " + item.name);
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fetch.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(
      true,
    );
  },
);

test.each(records)(
  "$title distinguishes missing records from a service failure",
  async ({ Page }) => {
    let status = 404;
    mockApi(() => Response.json({ message: "Request failed" }, { status }));
    mount(
      <Routes>
        <Route path=":id" element={<Page />} />
      </Routes>,
      "/unknown",
    );
    expect(
      await screen.findByRole("heading", { name: /not found/i }),
    ).toBeVisible();
    status = 500;
    click("Try again");
    expect(
      await screen.findByRole("heading", { name: "API unavailable" }),
    ).toBeVisible();
  },
);

test("deal form changes the stage, confirms discard and saves valid fields", async () => {
  const saved = vi.fn();
  const fetch = mockApi((url, init) => {
    if (init?.method === "PATCH") return Response.json({ item: deal });
    return Response.json({
      items: [url.pathname.endsWith("contacts") ? contact : organization],
    });
  });
  mount(<DealForm item={deal} onClose={vi.fn()} onSaved={saved} />);
  await screen.findByRole("option", { name: contact.name });
  fireEvent.change(screen.getByLabelText(/^Stage/), {
    target: { value: "won" },
  });
  click("Cancel");
  expect(screen.getByText("Discard unsaved changes?")).toBeVisible();
  click("Keep editing");
  click("Save deal");
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(
    fetch.mock.calls.find(([, init]) => init?.method === "PATCH")?.[1]?.body,
  ).toContain('"stage":"won"');
});

test("activity form preserves input after a save error and sends the selected parent", async () => {
  let fail = true;
  const saved = vi.fn();
  const fetch = mockApi(() =>
    fail
      ? Response.json({ message: "Please retry" }, { status: 422 })
      : Response.json({}),
  );
  mount(
    <ActivityForm
      resource="contacts"
      id={contact.id}
      onClose={vi.fn()}
      onSaved={saved}
    />,
  );
  fireEvent.change(screen.getByLabelText(/^Description/), {
    target: { value: "A useful call" },
  });
  fireEvent.change(screen.getByLabelText("Activity type"), {
    target: { value: "call" },
  });
  click("Save activity");
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.getByLabelText(/^Description/)).toHaveValue("A useful call");
  fail = false;
  click("Save activity");
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(fetch.mock.lastCall?.[1]?.body).toContain('"contact_id":"contact"');
});

test("pipeline restores a rejected move and retries it", async () => {
  let reject = true;
  let board: Board = {
    revision: 1,
    totals: { value_cents: 50000, expected_revenue_cents: 5000 },
    columns: stages.map((stage) =>
      stage === "new"
        ? {
            stage,
            deals: [deal],
            count: 1,
            value_cents: 50000,
            expected_revenue_cents: 5000,
          }
        : {
            stage,
            deals: [],
            count: 0,
            value_cents: 0,
            expected_revenue_cents: 0,
          },
    ),
  };
  mockApi((url) => {
    if (url.pathname.endsWith("/move")) {
      if (reject)
        return Response.json({ message: "Cannot move" }, { status: 422 });
      board = preview(board, { id: deal.id, stage: "won", index: 0 });
    }
    return Response.json(board);
  });
  mount(<PipelinePage />);
  const label = "Stage for " + deal.name;
  fireEvent.change(await screen.findByLabelText(label), {
    target: { value: "won" },
  });
  expect(
    await screen.findByRole("button", { name: "Retry move" }),
  ).toBeVisible();
  expect(screen.getByLabelText(label)).toHaveValue("new");
  reject = false;
  click("Retry move");
  await waitFor(() => expect(screen.getByLabelText(label)).toHaveValue("won"));
});

function timelineFixture(fail = false) {
  const occurred_at = "2026-12-10T12:00:00Z";
  const source = { resource: "deals", id: deal.id, name: deal.name } as const;
  const event: StageEvent = {
    id: "stage",
    kind: "stage",
    source,
    occurred_at,
    from_stage: "new",
    to_stage: "qualified",
  };
  let activity: Activity | undefined = {
    id: "activity",
    kind: "activity",
    type: "call",
    source,
    occurred_at,
    description: "Follow up with Jo",
    follow_up_date: "2026-12-11",
    completed_at: null,
  };
  mockApi((url, init) => {
    if (url.pathname.endsWith("/timeline"))
      return Response.json({ items: activity ? [event, activity] : [event] });
    if (init?.method === "DELETE") {
      activity = undefined;
      return new Response(null, { status: 204 });
    }
    if (fail)
      return Response.json({ message: "Save rejected" }, { status: 422 });
    const data = JSON.parse(String(init?.body));
    if (activity)
      activity = {
        ...activity,
        description: data.description ?? activity.description,
        completed_at: data.completed ? occurred_at : null,
      };
    return Response.json({});
  });
  mount(<Timeline resource="deals" id={deal.id} />);
  return () => {
    fail = false;
  };
}

test("timeline retries completion and reopens a follow-up", async () => {
  const recover = timelineFixture(true);
  expect(await screen.findByText("New to Qualified")).toBeVisible();
  click("Complete follow-up");
  expect(await screen.findByRole("alert")).toBeVisible();
  recover();
  click("Complete follow-up");
  expect(
    await screen.findByRole("button", { name: "Reopen follow-up" }),
  ).toBeVisible();
  click("Reopen follow-up");
  expect(
    await screen.findByRole("button", { name: "Complete follow-up" }),
  ).toBeVisible();
});

test("timeline edits and deletes an activity while keeping stage history", async () => {
  timelineFixture();
  expect(await screen.findByText("New to Qualified")).toBeVisible();
  click("Log activity");
  click("Cancel");
  click("Edit activity");
  const description = screen.getByLabelText(/^Description/);
  expect(description).toHaveValue("Follow up with Jo");
  fireEvent.change(description, { target: { value: "Send quote" } });
  click("Cancel");
  expect(screen.getByText("Discard unsaved changes?")).toBeVisible();
  click("Keep editing");
  click("Save activity");
  expect(
    await screen.findByText("Send quote", { selector: ".timeline p" }),
  ).toBeVisible();
  click("Delete activity");
  click("Delete");
  await waitFor(() => expect(screen.queryByText("Send quote")).toBeNull());
  expect(screen.getByText("New to Qualified")).toBeVisible();
});

test.each(records)(
  "$title can save an edited record",
  async ({ path, singular, Page, item }) => {
    const original = item.name;
    let name = original;
    mockApi((url, init) => {
      if (init?.method === "PATCH") name = JSON.parse(String(init.body)).name;
      if (url.pathname === "/api/" + path)
        return Response.json({ items: [{ ...item, name }], total: 1 });
      if (url.pathname.endsWith("organizations"))
        return Response.json({ items: [organization] });
      if (url.pathname.endsWith("contacts"))
        return Response.json({ items: [contact] });
      return empty();
    });
    mount(<Page />);
    expect(await screen.findByRole("link", { name: original })).toBeVisible();
    click("Edit");
    if (path === "deals")
      await screen.findByRole("option", { name: contact.name });
    fireEvent.change(screen.getByLabelText(/^Name/), {
      target: { value: original + " updated" },
    });
    click("Save " + singular);
    expect(
      await screen.findByRole("link", { name: original + " updated" }),
    ).toBeVisible();
  },
);

test("canceling a dirty contact restores focus after confirming discard", async () => {
  mockApi(() => empty());
  mount(<ContactsPage />);
  await screen.findByText("No contacts yet");
  const opener = screen.getAllByRole("button", { name: "Add contact" })[0];
  opener.focus();
  fireEvent.click(opener);
  const name = screen.getByLabelText(/^Name/);
  expect(name).toHaveFocus();
  fireEvent.change(name, { target: { value: "New contact" } });
  fireEvent(
    screen.getByRole("dialog"),
    new Event("cancel", { cancelable: true }),
  );
  click("Keep editing");
  expect(name).toHaveValue("New contact");
  click("Cancel");
  click("Discard changes");
  expect(opener).toHaveFocus();
});

test.each([409, 500])(
  "pipeline refreshes a failed move (%i) before accepting another",
  async (status) => {
    let phase = "loading";
    const board: Board = {
      revision: 1,
      totals: { value_cents: 50000, expected_revenue_cents: 5000 },
      columns: stages.map((stage) =>
        stage === "new"
          ? {
              stage,
              deals: [deal],
              count: 1,
              value_cents: 50000,
              expected_revenue_cents: 5000,
            }
          : {
              stage,
              deals: [],
              count: 0,
              value_cents: 0,
              expected_revenue_cents: 0,
            },
      ),
    };
    mockApi((url) => {
      if (url.pathname.endsWith("/move")) {
        phase = "offline";
        return Response.json({ message: "Move rejected" }, { status });
      }
      return phase === "offline"
        ? Response.json({ message: "Offline" }, { status: 503 })
        : Response.json(board);
    });
    mount(<PipelinePage />);
    expect(screen.getByRole("status")).toHaveTextContent(/Loading pipeline/);
    const stage = await screen.findByLabelText("Stage for " + deal.name);
    fireEvent.change(stage, { target: { value: "won" } });
    expect(
      await screen.findByRole("button", { name: /Refresh board/i }),
    ).toBeVisible();
    phase = "ready";
    click(/Refresh board/i);
    await waitFor(() => expect(stage).toBeEnabled());
    expect(stage).toHaveValue("new");
    click("Add deal to Qualified");
    expect(screen.getByLabelText("Stage", { selector: "select" })).toHaveValue(
      "qualified",
    );
    click("Cancel");
  },
);
