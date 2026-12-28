import { describe, expect, it } from "vitest";
import type { BoardDetail, Card } from "../api/types";
import { locateCard, moveCard } from "./board";

function card(id: string, columnId: string, position: number): Card {
  return {
    id,
    columnId,
    title: id.toUpperCase(),
    description: "",
    position,
    dueDate: null,
    createdAt: "",
    updatedAt: "",
  };
}

const board: BoardDetail = {
  id: "b1",
  ownerId: "u1",
  title: "Board",
  description: "",
  createdAt: "",
  updatedAt: "",
  columns: [
    { id: "todo", boardId: "b1", title: "To do", position: 0, cards: [card("a", "todo", 0), card("b", "todo", 1), card("c", "todo", 2)] },
    { id: "doing", boardId: "b1", title: "Doing", position: 1, cards: [card("x", "doing", 0)] },
    { id: "done", boardId: "b1", title: "Done", position: 2, cards: [] },
  ],
};

const layout = (b: BoardDetail) =>
  Object.fromEntries(b.columns.map((col) => [col.id, col.cards.map((c) => `${c.id}${c.position}`)]));

describe("locateCard", () => {
  it("finds a card's column and index", () => {
    expect(locateCard(board, "b")).toEqual({ columnId: "todo", index: 1 });
    expect(locateCard(board, "nope")).toBeNull();
  });
});

describe("moveCard", () => {
  it("reorders within a column", () => {
    expect(layout(moveCard(board, "c", "todo", 0)).todo).toEqual(["c0", "a1", "b2"]);
  });

  it("moves across columns and re-numbers both", () => {
    const result = moveCard(board, "a", "doing", 1);
    expect(layout(result)).toEqual({ todo: ["b0", "c1"], doing: ["x0", "a1"], done: [] });
    expect(result.columns[1].cards[1].columnId).toBe("doing");
  });

  it("moves into an empty column", () => {
    expect(layout(moveCard(board, "x", "done", 0))).toMatchObject({ doing: [], done: ["x0"] });
  });

  it("clamps the index", () => {
    expect(layout(moveCard(board, "a", "doing", 50)).doing).toEqual(["x0", "a1"]);
  });

  it("does not mutate the input and leaves untouched columns as-is", () => {
    const result = moveCard(board, "a", "doing", 0);
    expect(board.columns[0].cards).toHaveLength(3);
    expect(result.columns[2]).toBe(board.columns[2]);
  });

  it("ignores unknown cards or columns", () => {
    expect(moveCard(board, "nope", "todo", 0)).toBe(board);
    expect(moveCard(board, "a", "nope", 0)).toBe(board);
  });
});
