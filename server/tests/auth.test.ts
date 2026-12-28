import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { setupApp } from "./helpers.js";

describe("auth", () => {
  let app: ReturnType<typeof setupApp>["app"];

  beforeEach(() => {
    ({ app } = setupApp());
  });

  const credentials = {
    email: "Ada@Example.com",
    name: "Ada Lovelace",
    password: "analytical-engine",
  };

  describe("POST /api/auth/register", () => {
    it("creates an account and returns a token", async () => {
      const res = await request(app).post("/api/auth/register").send(credentials);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ email: "ada@example.com", name: "Ada Lovelace" });
      expect(res.body.user).not.toHaveProperty("passwordHash");
    });

    it("rejects a duplicate email regardless of case", async () => {
      await request(app).post("/api/auth/register").send(credentials);
      const res = await request(app)
        .post("/api/auth/register")
        .send({ ...credentials, email: "ADA@example.com" });

      expect(res.status).toBe(409);
    });

    it("validates the input", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "not-an-email", name: "", password: "short" });

      expect(res.status).toBe(400);
      expect(res.body.details.map((d: { path: string }) => d.path)).toEqual(
        expect.arrayContaining(["email", "name", "password"]),
      );
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(credentials);
    });

    it("logs in with the correct password", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: credentials.email, password: credentials.password });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
    });

    it("rejects a wrong password", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: credentials.email, password: "wrong-password" });

      expect(res.status).toBe(401);
    });

    it("rejects an unknown email with the same message", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: "whatever-123" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Invalid email or password");
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns the current user for a valid token", async () => {
      const { body } = await request(app).post("/api/auth/register").send(credentials);
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(body.user.id);
    });

    it("requires a token", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
    });

    it("rejects a tampered token", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer not.a.real-token");
      expect(res.status).toBe(401);
    });
  });
});
