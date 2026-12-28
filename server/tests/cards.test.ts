import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { registerUser, setupApp } from "./helpers.js";

type App = ReturnType<typeof setupApp>["app"];
type Auth = { Authorization: string };
type BoardDetail = {
  columns: { id: string; title: string; cards: { id: string; title: string; position: number }[] }[];
};

describe("cards", () => {
  let app: App;
  let auth: Auth;
  let boardId: string;
  let todoId: string;
  let doingId: string;

  async function board(): Promise<BoardDetail> {
    const res = await request(app).get(`/api/boards/${boardId}`).set(auth);
    return res.body.board;
  }

  async function addCard(columnId: string, title: string) {
    const res = await request(app).post("/api/cards").set(auth).send({ columnId, title });
    expect(res.status).toBe(201);
    return res.body.card as { id: string; title: string; position: number };
  }

  const titlesIn = (detail: BoardDetail, index: number) =>
    detail.columns[index].cards.map((c) => c.title);

  beforeEach(async () => {
    ({ app } = setupApp());
    ({ auth } = await registerUser(app));
    const res = await request(app).post("/api/boards").set(auth).send({ title: "Sprint" });
    boardId = res.body.board.id;
    const detail = await board();
    [todoId, doingId] = detail.columns.map((c) => c.id);
  });

  it("creates cards in order", async () => {
    await addCard(todoId, "Write spec");
    const second = await addCard(todoId, "Build API");

    expect(second.position).toBe(1);
    expect(titlesIn(await board(), 0)).toEqual(["Write spec", "Build API"]);
  });

  it("updates a card and clears its due date", async () => {
    const card = await addCard(todoId, "Ship it");

    const withDate = await request(app)
      .patch(`/api/cards/${card.id}`)
      .set(auth)
      .send({ description: "Before Friday", dueDate: "2027-01-15" });
    expect(withDate.body.card).toMatchObject({ description: "Before Friday", dueDate: "2027-01-15" });

    const cleared = await request(app).patch(`/api/cards/${card.id}`).set(auth).send({ dueDate: null });
    expect(cleared.body.card.dueDate).toBeNull();
    expect(cleared.body.card.description).toBe("Before Friday");
  });

  it("rejects an invalid due date", async () => {
    const card = await addCard(todoId, "Ship it");
    const res = await request(app)
      .patch(`/api/cards/${card.id}`)
      .set(auth)
      .send({ dueDate: "next tuesday" });
    expect(res.status).toBe(400);
  });

  it("reorders cards within a column", async () => {
    await addCard(todoId, "A");
    await addCard(todoId, "B");
    const c = await addCard(todoId, "C");

    await request(app).post(`/api/cards/${c.id}/move`).set(auth).send({ columnId: todoId, position: 0 });

    expect(titlesIn(await board(), 0)).toEqual(["C", "A", "B"]);
  });

  it("moves a card to another column and re-numbers both", async () => {
    const a = await addCard(todoId, "A");
    await addCard(todoId, "B");
    await addCard(doingId, "X");

    const res = await request(app)
      .post(`/api/cards/${a.id}/move`)
      .set(auth)
      .send({ columnId: doingId, position: 1 });
    expect(res.status).toBe(200);
    expect(res.body.card).toMatchObject({ columnId: doingId, position: 1 });

    const detail = await board();
    expect(detail.columns[0].cards.map((c) => [c.title, c.position])).toEqual([["B", 0]]);
    expect(detail.columns[1].cards.map((c) => [c.title, c.position])).toEqual([
      ["X", 0],
      ["A", 1],
    ]);
  });

  it("refuses to move a card to another board", async () => {
    const card = await addCard(todoId, "A");
    const other = await request(app).post("/api/boards").set(auth).send({ title: "Other" });
    const otherColumn = (await request(app).get(`/api/boards/${other.body.board.id}`).set(auth)).body
      .board.columns[0].id;

    const res = await request(app)
      .post(`/api/cards/${card.id}/move`)
      .set(auth)
      .send({ columnId: otherColumn, position: 0 });
    expect(res.status).toBe(400);
  });

  it("deletes a card and closes the gap", async () => {
    await addCard(todoId, "A");
    const b = await addCard(todoId, "B");
    await addCard(todoId, "C");

    const res = await request(app).delete(`/api/cards/${b.id}`).set(auth);
    expect(res.status).toBe(204);

    const cards = (await board()).columns[0].cards;
    expect(cards.map((c) => [c.title, c.position])).toEqual([
      ["A", 0],
      ["C", 1],
    ]);
  });

  it("does not expose cards to other users", async () => {
    const card = await addCard(todoId, "Secret");
    const intruder = await registerUser(app, "Intruder");

    const update = await request(app)
      .patch(`/api/cards/${card.id}`)
      .set(intruder.auth)
      .send({ title: "Owned" });
    const create = await request(app)
      .post("/api/cards")
      .set(intruder.auth)
      .send({ columnId: todoId, title: "Sneaky" });

    expect([update.status, create.status]).toEqual([404, 404]);
  });
});
