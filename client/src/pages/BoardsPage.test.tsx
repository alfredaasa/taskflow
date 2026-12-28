import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../api/client";
import type { BoardSummary } from "../api/types";
import { mockApi, renderApp } from "../test/render";

const user = { id: "u1", email: "ada@example.com", name: "Ada", createdAt: "2026-01-01" };

function summary(overrides: Partial<BoardSummary>): BoardSummary {
  return {
    id: "b1",
    ownerId: "u1",
    title: "Roadmap",
    description: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    columnCount: 3,
    cardCount: 1,
    ...overrides,
  };
}

describe("BoardsPage", () => {
  beforeEach(() => {
    tokenStore.set("tok");
  });

  it("shows an empty state", async () => {
    mockApi({
      "GET /auth/me": () => ({ status: 200, body: { user } }),
      "GET /boards": () => ({ status: 200, body: { boards: [] } }),
    });
    renderApp("/");

    expect(await screen.findByText("No boards yet")).toBeInTheDocument();
  });

  it("lists boards with their counts", async () => {
    mockApi({
      "GET /auth/me": () => ({ status: 200, body: { user } }),
      "GET /boards": () => ({
        status: 200,
        body: { boards: [summary({ title: "Roadmap", cardCount: 4 })] },
      }),
    });
    renderApp("/");

    const link = await screen.findByRole("link", { name: /Roadmap/ });
    expect(link).toHaveAttribute("href", "/boards/b1");
    expect(within(link).getByText(/3 columns · 4 cards/)).toBeInTheDocument();
  });

  it("creates a board and refreshes the list", async () => {
    let boards: BoardSummary[] = [];
    const calls = mockApi({
      "GET /auth/me": () => ({ status: 200, body: { user } }),
      "GET /boards": () => ({ status: 200, body: { boards } }),
      "POST /boards": (body) => {
        const created = summary({ id: "b2", title: (body as { title: string }).title });
        boards = [created];
        return { status: 201, body: { board: created } };
      },
    });
    renderApp("/");

    const input = await screen.findByLabelText("New board title");
    await userEvent.type(input, "  Hiring plan  ");
    await userEvent.click(screen.getByRole("button", { name: "Create board" }));

    expect(await screen.findByRole("link", { name: /Hiring plan/ })).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ title: "Hiring plan" });
  });

  it("deletes a board after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    mockApi({
      "GET /auth/me": () => ({ status: 200, body: { user } }),
      "GET /boards": () => ({ status: 200, body: { boards: [summary({})] } }),
      "DELETE /boards/b1": () => ({ status: 204 }),
    });
    renderApp("/");

    await userEvent.click(await screen.findByRole("button", { name: "Delete board Roadmap" }));

    expect(await screen.findByText("No boards yet")).toBeInTheDocument();
  });
});
