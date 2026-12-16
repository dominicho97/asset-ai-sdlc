import { expect, test } from "vitest";
import { preview, type Board } from "./PipelinePage";
import { type Deal } from "../deals";

test("optimistic move preserves the snapshot, resets stage probability and excludes closed cards", () => {
  const card: Deal = {
    id: "a",
    name: "A",
    organization_id: "o",
    organization_name: "Org",
    main_contact_id: "c",
    main_contact_name: "Contact",
    value_cents: 10000,
    probability: 42,
    stage: "proposal",
    late: false,
    expected_close_date: "2099-12-10",
    actual_close_date: null,
    position: 0,
  };
  const board: Board = {
    revision: 4,
    totals: { value_cents: 10000, expected_revenue_cents: 4200 },
    columns: [
      {
        stage: "proposal",
        count: 1,
        deals: [card],
        value_cents: 10000,
        expected_revenue_cents: 4200,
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
  const result = preview(board, { id: "a", stage: "won", index: 0 });
  expect(result.columns[1].deals[0].probability).toBe(100);
  expect(result.totals).toEqual({ value_cents: 0, expected_revenue_cents: 0 });
  expect(board.columns[0].deals[0]).toEqual(card);

  const largeBoard: Board = {
    ...board,
    columns: [
      {
        ...board.columns[0],
        count: 2,
        deals: [
          { ...card, value_cents: Number.MAX_SAFE_INTEGER, probability: 100 },
          { ...card, id: "b", value_cents: 2, probability: 100, position: 1 },
        ],
      },
    ],
  };
  expect(
    preview(largeBoard, { id: "a", stage: "proposal", index: 1 }).totals,
  ).toEqual({
    value_cents: "9007199254740993",
    expected_revenue_cents: "9007199254740993",
  });
});
