import { expect, test } from "vitest";
import { dateOnly, money, percent } from "./format";

test("formats USD, percentages and calendar dates", () => {
  expect(money(10001)).toBe("USD 100.01");
  expect(money(Number.MAX_SAFE_INTEGER)).toBe("USD 90,071,992,547,409.91");
  expect(money("9007199254740993")).toBe("USD 90,071,992,547,409.93");
  expect(percent(42)).toBe("42%");
  expect(dateOnly(null)).toBe("—");
  expect(dateOnly("2026-12-10")).toBe("Dec 10, 2026");
});
