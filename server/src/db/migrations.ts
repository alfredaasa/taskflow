export interface Migration {
  id: number;
  name: string;
  sql: string;
}

const now = "(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))";

/**
 * Ordered list of schema migrations. Never edit a migration that has shipped —
 * add a new one instead.
 */
export const migrations: Migration[] = [
  {
    id: 1,
    name: "initial_schema",
    sql: `
      CREATE TABLE users (
        id            TEXT PRIMARY KEY,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at    TEXT NOT NULL DEFAULT ${now}
      );

      CREATE TABLE boards (
        id          TEXT PRIMARY KEY,
        owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title       TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        created_at  TEXT NOT NULL DEFAULT ${now},
        updated_at  TEXT NOT NULL DEFAULT ${now}
      );
      CREATE INDEX idx_boards_owner ON boards(owner_id);

      CREATE TABLE columns (
        id         TEXT PRIMARY KEY,
        board_id   TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
        title      TEXT NOT NULL,
        position   INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT ${now}
      );
      CREATE INDEX idx_columns_board ON columns(board_id, position);

      CREATE TABLE cards (
        id          TEXT PRIMARY KEY,
        column_id   TEXT NOT NULL REFERENCES columns(id) ON DELETE CASCADE,
        title       TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        position    INTEGER NOT NULL,
        due_date    TEXT,
        created_at  TEXT NOT NULL DEFAULT ${now},
        updated_at  TEXT NOT NULL DEFAULT ${now}
      );
      CREATE INDEX idx_cards_column ON cards(column_id, position);
    `,
  },
];
