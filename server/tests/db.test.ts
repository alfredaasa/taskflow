import { describe, expect, it } from "vitest";
import { migrate, openDatabase, transaction } from "../src/db/index.js";
import { migrations } from "../src/db/migrations.js";

describe("database", () => {
  it("applies every migration once", () => {
    const db = openDatabase(":memory:");
    migrate(db); // running again must be a no-op

    const rows = db.prepare("SELECT id FROM schema_migrations ORDER BY id").all();
    expect(rows.map((r) => Number(r.id))).toEqual(migrations.map((m) => m.id));
  });

  it("creates the core tables", () => {
    const db = openDatabase(":memory:");
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((r) => r.name);

    expect(tables).toEqual(
      expect.arrayContaining(["users", "boards", "columns", "cards"]),
    );
  });

  it("cascades deletes from boards to columns and cards", () => {
    const db = openDatabase(":memory:");
    db.exec(`
      INSERT INTO users (id, email, name, password_hash) VALUES ('u1', 'a@b.co', 'A', 'x');
      INSERT INTO boards (id, owner_id, title) VALUES ('b1', 'u1', 'Board');
      INSERT INTO columns (id, board_id, title, position) VALUES ('c1', 'b1', 'Todo', 0);
      INSERT INTO cards (id, column_id, title, position) VALUES ('k1', 'c1', 'Card', 0);
    `);

    db.prepare("DELETE FROM boards WHERE id = ?").run("b1");

    expect(db.prepare("SELECT COUNT(*) AS n FROM columns").get()?.n).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM cards").get()?.n).toBe(0);
  });

  it("rolls back a failed transaction", () => {
    const db = openDatabase(":memory:");

    expect(() =>
      transaction(db, () => {
        db.prepare("INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)").run(
          "u1",
          "a@b.co",
          "A",
          "x",
        );
        throw new Error("boom");
      }),
    ).toThrow("boom");

    expect(db.prepare("SELECT COUNT(*) AS n FROM users").get()?.n).toBe(0);
  });
});
