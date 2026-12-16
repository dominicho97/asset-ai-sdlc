import { describe, it, expect } from "vitest";
import { insertCard } from "./BoardFixture";
describe("insertion contract", () => {
  it("places within the remaining column and accepts an empty stage", () => {
    const initial = { New: ["A", "B", "C"], Qualified: [] };
    const reordered = insertCard(initial, "A", "New", 2);
    expect(reordered.New).toEqual(["B", "C", "A"]);
    expect(insertCard(reordered, "B", "Qualified", 0)).toEqual({
      New: ["C", "A"],
      Qualified: ["B"],
    });
    expect(initial.New).toEqual(["A", "B", "C"]);
  });
});
