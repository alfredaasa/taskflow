import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { registerUser, setupApp } from "./helpers.js";

type App = ReturnType<typeof setupApp>["app"];
type Auth = { Authorization: string };

async function createBoard(app: App, auth: Auth, title = "Launch plan") {
  const res = await request(app).post("/api/boards").set(auth).send({ title });
  expect(res.status).toBe(201);
  return res.body.board as { id: string; title: string };
}

async function getBoard(app: App, auth: Auth, id: string) {
  const res = await request(app).get(`/api/boards/${id}`).set(auth);
  expect(res.status).toBe(200);
  return res.body.board as {
    id: string;
    title: string;
    columns: { id: string; title: string; position: number; cards: unknown[] }[];
  };
}

describe("boards", () => {
  let app: App;
  let auth: Auth;

  beforeEach(async () => {
    ({ app } = setupApp());
    ({ auth } = await registerUser(app));
  });

  it("requires authentication", async () => {
    const res = await request(app).get("/api/boards");
    expect(res.status).toBe(401);
  });

  it("creates a board with default columns", async () => {
    const board = await createBoard(app, auth);
    const detail = await getBoard(app, auth, board.id);

    expect(detail.columns.map((c) => c.title)).toEqual(["To do", "In progress", "Done"]);
    expect(detail.columns.map((c) => c.position)).toEqual([0, 1, 2]);
  });

  it("lists only the current user's boards with counts", async () => {
    await createBoard(app, auth, "Mine");
    const other = await registerUser(app, "Someone Else");
    await createBoard(app, other.auth, "Theirs");

    const res = await request(app).get("/api/boards").set(auth);

    expect(res.body.boards).toHaveLength(1);
    expect(res.body.boards[0]).toMatchObject({ title: "Mine", columnCount: 3, cardCount: 0 });
  });

  it("updates and deletes a board", async () => {
    const board = await createBoard(app, auth);

    const updated = await request(app)
      .patch(`/api/boards/${board.id}`)
      .set(auth)
      .send({ title: "Renamed", description: "Q3 goals" });
    expect(updated.body.board).toMatchObject({ title: "Renamed", description: "Q3 goals" });

    const deleted = await request(app).delete(`/api/boards/${board.id}`).set(auth);
    expect(deleted.status).toBe(204);

    const missing = await request(app).get(`/api/boards/${board.id}`).set(auth);
    expect(missing.status).toBe(404);
  });

  it("hides other users' boards behind a 404", async () => {
    const board = await createBoard(app, auth);
    const intruder = await registerUser(app, "Intruder");

    const read = await request(app).get(`/api/boards/${board.id}`).set(intruder.auth);
    const write = await request(app)
      .patch(`/api/boards/${board.id}`)
      .set(intruder.auth)
      .send({ title: "Hacked" });
    const remove = await request(app).delete(`/api/boards/${board.id}`).set(intruder.auth);

    expect([read.status, write.status, remove.status]).toEqual([404, 404, 404]);
  });

  it("rejects an empty update", async () => {
    const board = await createBoard(app, auth);
    const res = await request(app).patch(`/api/boards/${board.id}`).set(auth).send({});
    expect(res.status).toBe(400);
  });
});

describe("columns", () => {
  let app: App;
  let auth: Auth;
  let boardId: string;

  beforeEach(async () => {
    ({ app } = setupApp());
    ({ auth } = await registerUser(app));
    boardId = (await createBoard(app, auth)).id;
  });

  it("appends a new column at the end", async () => {
    const res = await request(app)
      .post(`/api/boards/${boardId}/columns`)
      .set(auth)
      .send({ title: "Review" });

    expect(res.status).toBe(201);
    expect(res.body.column).toMatchObject({ title: "Review", position: 3 });
  });

  it("renames and reorders a column", async () => {
    const [todo] = (await getBoard(app, auth, boardId)).columns;

    const res = await request(app)
      .patch(`/api/columns/${todo.id}`)
      .set(auth)
      .send({ title: "Backlog", position: 2 });
    expect(res.status).toBe(200);

    const titles = (await getBoard(app, auth, boardId)).columns.map((c) => c.title);
    expect(titles).toEqual(["In progress", "Done", "Backlog"]);
  });

  it("closes the gap when a column is deleted", async () => {
    const [, inProgress] = (await getBoard(app, auth, boardId)).columns;

    const res = await request(app).delete(`/api/columns/${inProgress.id}`).set(auth);
    expect(res.status).toBe(204);

    const columns = (await getBoard(app, auth, boardId)).columns;
    expect(columns.map((c) => [c.title, c.position])).toEqual([
      ["To do", 0],
      ["Done", 1],
    ]);
  });

  it("does not let other users modify columns", async () => {
    const [todo] = (await getBoard(app, auth, boardId)).columns;
    const intruder = await registerUser(app, "Intruder");

    const res = await request(app)
      .patch(`/api/columns/${todo.id}`)
      .set(intruder.auth)
      .send({ title: "Mine now" });
    expect(res.status).toBe(404);
  });
});
