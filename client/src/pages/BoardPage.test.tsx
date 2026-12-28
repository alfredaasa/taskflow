import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { tokenStore } from "../api/client";
import type { BoardDetail, Card } from "../api/types";
import { mockApi, renderApp } from "../test/render";

const user = { id: "u1", email: "ada@example.com", name: "Ada", createdAt: "2026-01-01" };

function card(id: string, columnId: string, title: string, extra: Partial<Card> = {}): Card {
  return {
    id,
    columnId,
    title,
    description: "",
    position: 0,
    dueDate: null,
    createdAt: "",
    updatedAt: "",
    ...extra,
  };
}

function makeBoard(): BoardDetail {
  return {
    id: "b1",
    ownerId: "u1",
    title: "Launch",
    description: "",
    createdAt: "",
    updatedAt: "",
    columns: [
      {
        id: "todo",
        boardId: "b1",
        title: "To do",
        position: 0,
        cards: [card("k1", "todo", "Write copy", { dueDate: "2020-01-01" })],
      },
      { id: "done", boardId: "b1", title: "Done", position: 1, cards: [] },
    ],
  };
}

describe("BoardPage", () => {
  let board: BoardDetail;

  beforeEach(() => {
    tokenStore.set("tok");
    board = makeBoard();
  });

  const baseRoutes = () => ({
    "GET /auth/me": () => ({ status: 200, body: { user } }),
    "GET /boards/b1": () => ({ status: 200, body: { board } }),
  });

  it("renders columns and cards", async () => {
    mockApi(baseRoutes());
    renderApp("/boards/b1");

    const todo = await screen.findByRole("region", { name: "To do" });
    expect(within(todo).getByText("Write copy")).toBeInTheDocument();
    expect(within(todo).getByText(/Due Jan 1/)).toHaveClass("is-overdue");
    expect(screen.getByRole("region", { name: "Done" })).toBeInTheDocument();
  });

  it("shows a not-found message for missing boards", async () => {
    mockApi({
      "GET /auth/me": () => ({ status: 200, body: { user } }),
      "GET /boards/nope": () => ({ status: 404, body: { error: "Board not found" } }),
    });
    renderApp("/boards/nope");

    expect(await screen.findByRole("heading", { name: "Board not found" })).toBeInTheDocument();
  });

  it("adds a card to a column", async () => {
    const calls = mockApi({
      ...baseRoutes(),
      "POST /cards": (body) => {
        const { columnId, title } = body as { columnId: string; title: string };
        board.columns.find((c) => c.id === columnId)!.cards.push(card("k2", columnId, title));
        return { status: 201, body: { card: {} } };
      },
    });
    renderApp("/boards/b1");

    const done = await screen.findByRole("region", { name: "Done" });
    await userEvent.click(within(done).getByRole("button", { name: "+ Add card" }));
    await userEvent.type(within(done).getByLabelText("Card title"), "Celebrate{Enter}");

    expect(await within(done).findByText("Celebrate")).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ columnId: "done", title: "Celebrate" });
  });

  it("edits a card in the dialog", async () => {
    const calls = mockApi({
      ...baseRoutes(),
      "PATCH /cards/k1": (body) => {
        Object.assign(board.columns[0].cards[0], body);
        return { status: 200, body: { card: board.columns[0].cards[0] } };
      },
    });
    renderApp("/boards/b1");

    await userEvent.click(await screen.findByText("Write copy"));
    const dialog = await screen.findByRole("dialog", { name: "Edit card" });

    const title = within(dialog).getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Write launch copy");
    await userEvent.type(within(dialog).getByLabelText("Description"), "Homepage + email");
    await userEvent.clear(within(dialog).getByLabelText("Due date"));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Write launch copy")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      title: "Write launch copy",
      description: "Homepage + email",
      dueDate: null,
    });
  });

  it("renames a column inline", async () => {
    const calls = mockApi({
      ...baseRoutes(),
      "PATCH /columns/todo": (body) => {
        board.columns[0].title = (body as { title: string }).title;
        return { status: 200, body: { column: board.columns[0] } };
      },
    });
    renderApp("/boards/b1");

    await userEvent.click(await screen.findByRole("button", { name: "Column title: To do" }));
    const input = screen.getByLabelText("Column title");
    await userEvent.clear(input);
    await userEvent.type(input, "Backlog{Enter}");

    expect(await screen.findByRole("region", { name: "Backlog" })).toBeInTheDocument();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({ title: "Backlog" });
  });
});
