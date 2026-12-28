import { describe, expect, it } from "vitest";
import { insertAt } from "../src/db/positions.js";

describe("insertAt", () => {
  const ids = ["a", "b", "c", "d"];

  it("moves an item forward", () => {
    expect(insertAt(ids, "a", 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("moves an item backward", () => {
    expect(insertAt(ids, "d", 0)).toEqual(["d", "a", "b", "c"]);
  });

  it("inserts a new item", () => {
    expect(insertAt(ids, "x", 1)).toEqual(["a", "x", "b", "c", "d"]);
  });

  it("clamps out-of-range indexes", () => {
    expect(insertAt(ids, "a", 99)).toEqual(["b", "c", "d", "a"]);
    expect(insertAt(ids, "c", -5)).toEqual(["c", "a", "b", "d"]);
  });
});
