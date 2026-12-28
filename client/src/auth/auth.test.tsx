import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tokenStore } from "../api/client";
import { mockApi, renderApp } from "../test/render";

const user = { id: "u1", email: "ada@example.com", name: "Ada", createdAt: "2026-01-01" };

describe("authentication flow", () => {
  it("redirects anonymous visitors to the login page", async () => {
    mockApi({});
    const { router } = renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("logs in and stores the token", async () => {
    const calls = mockApi({
      "POST /auth/login": () => ({ status: 200, body: { user, token: "tok-1" } }),
    });
    const { router } = renderApp("/login");

    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret-password");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Ada")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    expect(tokenStore.get()).toBe("tok-1");
    expect(calls[0].body).toEqual({ email: "ada@example.com", password: "secret-password" });
  });

  it("shows the server error for bad credentials", async () => {
    mockApi({
      "POST /auth/login": () => ({ status: 401, body: { error: "Invalid email or password" } }),
    });
    renderApp("/login");

    await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("restores a session from a stored token", async () => {
    tokenStore.set("tok-2");
    mockApi({ "GET /auth/me": () => ({ status: 200, body: { user } }) });
    renderApp("/");

    expect(await screen.findByText("Ada")).toBeInTheDocument();
  });

  it("logs out when the stored token is rejected", async () => {
    tokenStore.set("expired");
    mockApi({ "GET /auth/me": () => ({ status: 401, body: { error: "Invalid or expired token" } }) });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });
});
