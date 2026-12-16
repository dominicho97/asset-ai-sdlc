import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import type { CollisionDetection } from "@dnd-kit/core";
import { BoardFixture } from "../BoardFixture";
import { PipelinePage, preview, type Board } from "./PipelinePage";
import type { Deal, Stage } from "../deals";

type ContextProps = React.ComponentProps<
  typeof import("@dnd-kit/core").DndContext
>;
const driver = vi.hoisted(() => ({
  context: undefined as ContextProps | undefined,
}));
vi.mock("@dnd-kit/core", async (load) => {
  const dnd = await load<typeof import("@dnd-kit/core")>();
  return {
    ...dnd,
    DndContext: (props: ContextProps) => {
      driver.context = props;
      return <dnd.DndContext>{props.children}</dnd.DndContext>;
    },
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  driver.context = undefined;
});

const rect = { top: 0, bottom: 20, left: 0, right: 20, width: 20, height: 20 };
function finish(id: string, target?: string, top = 0) {
  const translated = { ...rect, top, bottom: top + rect.height };
  act(() =>
    driver.context?.onDragEnd?.({
      active: {
        id,
        data: { current: undefined },
        rect: { current: { initial: rect, translated } },
      },
      over: target
        ? { id: target, data: { current: undefined }, rect, disabled: false }
        : null,
      delta: { x: 0, y: top },
      collisions: null,
      activatorEvent: new Event("keydown"),
    }),
  );
}

test("fixture inserts at the requested position and ignores a drop outside", () => {
  render(<BoardFixture />);
  const order = screen.getByLabelText("Saved order");
  finish("B");
  expect(order).toHaveTextContent('"New":["A","B","C"]');
  finish("B", "A");
  expect(order).toHaveTextContent('"New":["B","A","C"]');
  finish("B", "D", 10);
  expect(order).toHaveTextContent('"Qualified":["D","B","E"]');
  finish("B", "Won");
  expect(order).toHaveTextContent('"Won":["B"]');
});

test("pipeline handles pointer and keyboard drop targets and announces moves", async () => {
  const first: Deal = {
    id: "a",
    name: "First deal",
    organization_id: "o",
    organization_name: "Acme",
    main_contact_id: "c",
    main_contact_name: "Jo",
    stage: "new",
    value_cents: 500,
    probability: 10,
    expected_close_date: "2030-01-01",
    actual_close_date: null,
    position: 0,
    late: false,
  };
  const second: Deal = { ...first, id: "b", name: "Second deal", position: 1 };
  let board: Board = {
    revision: 1,
    totals: { value_cents: 1000, expected_revenue_cents: 100 },
    columns: [
      {
        stage: "new",
        count: 2,
        deals: [first, second],
        value_cents: 1000,
        expected_revenue_cents: 100,
      },
      {
        stage: "won",
        count: 0,
        deals: [],
        value_cents: 0,
        expected_revenue_cents: 0,
      },
    ],
  };
  const requests = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      const { stage, insertion_index } = JSON.parse(String(init.body)) as {
        stage: Stage;
        insertion_index: number;
      };
      const id = _url.includes("/b/") ? "b" : "a";
      board = {
        ...preview(board, { id, stage, index: insertion_index }),
        revision: board.revision + 1,
      };
    }
    return Response.json(board);
  });
  vi.stubGlobal("fetch", requests);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <PipelinePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByRole("link", { name: first.name });

  function collisions(point: { x: number; y: number } | null) {
    type Args = Parameters<CollisionDetection>[0];
    const boxes = new Map([
      ["new", { ...rect, bottom: 100, height: 100 }],
      ["won", { ...rect, left: 30, right: 50 }],
      ["b", { ...rect, top: 25, bottom: 45 }],
    ]);
    const result = driver.context?.collisionDetection?.({
      pointerCoordinates: point,
      collisionRect: rect,
      droppableRects: boxes,
      droppableContainers: [...boxes.keys()].map((id) => ({
        id,
        disabled: false,
        key: id,
        node: { current: null },
        rect: { current: null },
        data: { current: undefined },
      })),
      active: {
        id: "a",
        data: { current: undefined },
        rect: { current: { initial: rect, translated: rect } },
      },
    } satisfies Args);
    return result?.[0]?.id;
  }
  expect(collisions({ x: 10, y: 30 })).toBe("b");
  expect(collisions({ x: 10, y: 50 })).toBe("b");
  expect(collisions({ x: 40, y: 10 })).toBe("won");
  expect(collisions({ x: 120, y: 120 })).toBeUndefined();
  expect(collisions(null)).toBe("b");
  const announcements = driver.context?.accessibility?.announcements;
  const active = {
    id: "a",
    data: { current: undefined },
    rect: { current: { initial: rect, translated: rect } },
  };
  const over = {
    id: "won",
    data: { current: undefined },
    rect,
    disabled: false,
  };
  expect(announcements?.onDragStart?.({ active })).toBe("Picked up First deal");
  expect(announcements?.onDragOver?.({ active, over })).toBe(
    "First deal over Won",
  );
  expect(announcements?.onDragOver?.({ active, over: null })).toBe(
    "Outside the board",
  );
  expect(announcements?.onDragEnd?.({ active, over })).toBe(
    "Dropped First deal near Won",
  );
  expect(announcements?.onDragEnd?.({ active, over: null })).toBe(
    "Move cancelled",
  );
  finish("a", "missing");
  finish("a", "a");
  finish("a");
  expect(requests).toHaveBeenCalledTimes(1);

  finish("a", "b");
  await waitFor(() =>
    expect(board.columns[0].deals.map(({ id }) => id)).toEqual(["b", "a"]),
  );
  await waitFor(() => expect(screen.queryByText(/Saving move/)).toBeNull());
  finish("b", "won");
  await waitFor(() => expect(board.columns[1].deals[0].id).toBe("b"));
});
