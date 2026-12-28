import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, setUnauthorizedHandler, tokenStore } from "./client";

function mockFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends JSON with the stored token", async () => {
    tokenStore.set("abc123");
    const fetchMock = mockFetch(200, { ok: true });

    await api("POST", "/boards", { title: "Roadmap" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/boards");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer abc123",
      "Content-Type": "application/json",
    });
    expect(init.body).toBe(JSON.stringify({ title: "Roadmap" }));
  });

  it("returns undefined for 204 responses", async () => {
    mockFetch(204);
    await expect(api("DELETE", "/boards/1")).resolves.toBeUndefined();
  });

  it("throws an ApiError with server details", async () => {
    mockFetch(400, { error: "Validation failed", details: [{ path: "title", message: "Required" }] });

    const error = (await api("POST", "/boards", {}).catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: "Validation failed" });
    expect(error.details?.[0].path).toBe("title");
  });

  it("calls the unauthorized handler when a stored token is rejected", async () => {
    tokenStore.set("expired");
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(401, { error: "Invalid or expired token" });

    await expect(api("GET", "/boards")).rejects.toThrow(ApiError);
    expect(handler).toHaveBeenCalledOnce();
  });
});
