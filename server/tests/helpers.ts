import request from "supertest";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/db/index.js";

/** A fresh app backed by its own in-memory database. */
export function setupApp() {
  const db = openDatabase(":memory:");
  return { app: createApp(db), db };
}

let counter = 0;

/** Registers a new user and returns their token and an authed request helper. */
export async function registerUser(app: ReturnType<typeof createApp>, name = "Test User") {
  counter += 1;
  const email = `user${counter}@example.com`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, name, password: "correct-horse-battery" });

  if (res.status !== 201) {
    throw new Error(`Registration failed: ${res.status} ${JSON.stringify(res.body)}`);
  }

  const token: string = res.body.token;
  return {
    user: res.body.user as { id: string; email: string; name: string },
    token,
    auth: { Authorization: `Bearer ${token}` },
  };
}
