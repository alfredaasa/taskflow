import { randomUUID } from "node:crypto";
import type { Db } from "../../db/index.js";
import { transaction } from "../../db/index.js";
import { insertAt, orderedIds, writePositions } from "../../db/positions.js";

export interface Board {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardSummary extends Board {
  columnCount: number;
  cardCount: number;
}

export interface Column {
  id: string;
  boardId: string;
  title: string;
  position: number;
}

export interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string;
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardDetail extends Board {
  columns: (Column & { cards: Card[] })[];
}

const boardColumns = `
  b.id, b.owner_id AS ownerId, b.title, b.description,
  b.created_at AS createdAt, b.updated_at AS updatedAt`;

const columnColumns = `c.id, c.board_id AS boardId, c.title, c.position`;

export const cardColumns = `
  k.id, k.column_id AS columnId, k.title, k.description, k.position,
  k.due_date AS dueDate, k.created_at AS createdAt, k.updated_at AS updatedAt`;

export const DEFAULT_COLUMNS = ["To do", "In progress", "Done"];

export function createBoardRepository(db: Db) {
  const findBoard = (id: string, ownerId: string): Board | undefined =>
    db
      .prepare(`SELECT ${boardColumns} FROM boards b WHERE b.id = ? AND b.owner_id = ?`)
      .get(id, ownerId) as Board | undefined;

  const findColumn = (id: string, ownerId: string): Column | undefined =>
    db
      .prepare(
        `SELECT ${columnColumns} FROM columns c
         JOIN boards b ON b.id = c.board_id
         WHERE c.id = ? AND b.owner_id = ?`,
      )
      .get(id, ownerId) as Column | undefined;

  const touchBoard = (boardId: string) =>
    db
      .prepare("UPDATE boards SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(boardId);

  return {
    findBoard,
    findColumn,
    touchBoard,

    listBoards(ownerId: string): BoardSummary[] {
      return db
        .prepare(
          `SELECT ${boardColumns},
             (SELECT COUNT(*) FROM columns c WHERE c.board_id = b.id) AS columnCount,
             (SELECT COUNT(*) FROM cards k JOIN columns c ON c.id = k.column_id
               WHERE c.board_id = b.id) AS cardCount
           FROM boards b
           WHERE b.owner_id = ?
           ORDER BY b.updated_at DESC`,
        )
        .all(ownerId) as unknown as BoardSummary[];
    },

    getBoardDetail(id: string, ownerId: string): BoardDetail | undefined {
      const board = findBoard(id, ownerId);
      if (!board) return undefined;

      const columns = db
        .prepare(`SELECT ${columnColumns} FROM columns c WHERE c.board_id = ? ORDER BY c.position`)
        .all(id) as unknown as Column[];

      const cards = db
        .prepare(
          `SELECT ${cardColumns} FROM cards k
           JOIN columns c ON c.id = k.column_id
           WHERE c.board_id = ?
           ORDER BY k.position`,
        )
        .all(id) as unknown as Card[];

      return {
        ...board,
        columns: columns.map((column) => ({
          ...column,
          cards: cards.filter((card) => card.columnId === column.id),
        })),
      };
    },

    createBoard(ownerId: string, input: { title: string; description?: string }): Board {
      const id = randomUUID();
      transaction(db, () => {
        db.prepare("INSERT INTO boards (id, owner_id, title, description) VALUES (?, ?, ?, ?)").run(
          id,
          ownerId,
          input.title,
          input.description ?? "",
        );
        const insertColumn = db.prepare(
          "INSERT INTO columns (id, board_id, title, position) VALUES (?, ?, ?, ?)",
        );
        DEFAULT_COLUMNS.forEach((title, position) =>
          insertColumn.run(randomUUID(), id, title, position),
        );
      });
      return findBoard(id, ownerId)!;
    },

    updateBoard(id: string, ownerId: string, input: { title?: string; description?: string }) {
      const board = findBoard(id, ownerId);
      if (!board) return undefined;

      db.prepare(
        `UPDATE boards SET title = ?, description = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      ).run(input.title ?? board.title, input.description ?? board.description, id);
      return findBoard(id, ownerId)!;
    },

    deleteBoard(id: string, ownerId: string): boolean {
      const result = db.prepare("DELETE FROM boards WHERE id = ? AND owner_id = ?").run(id, ownerId);
      return result.changes > 0;
    },

    createColumn(boardId: string, title: string): Column {
      const id = randomUUID();
      const position = orderedIds(db, "columns", "board_id", boardId).length;
      db.prepare("INSERT INTO columns (id, board_id, title, position) VALUES (?, ?, ?, ?)").run(
        id,
        boardId,
        title,
        position,
      );
      touchBoard(boardId);
      return db.prepare(`SELECT ${columnColumns} FROM columns c WHERE c.id = ?`).get(id) as unknown as Column;
    },

    updateColumn(column: Column, input: { title?: string; position?: number }): Column {
      transaction(db, () => {
        if (input.title !== undefined) {
          db.prepare("UPDATE columns SET title = ? WHERE id = ?").run(input.title, column.id);
        }
        if (input.position !== undefined) {
          const ids = orderedIds(db, "columns", "board_id", column.boardId);
          writePositions(db, "columns", insertAt(ids, column.id, input.position));
        }
        touchBoard(column.boardId);
      });
      return db.prepare(`SELECT ${columnColumns} FROM columns c WHERE c.id = ?`).get(column.id) as unknown as Column;
    },

    deleteColumn(column: Column): void {
      transaction(db, () => {
        db.prepare("DELETE FROM columns WHERE id = ?").run(column.id);
        writePositions(db, "columns", orderedIds(db, "columns", "board_id", column.boardId));
        touchBoard(column.boardId);
      });
    },
  };
}

export type BoardRepository = ReturnType<typeof createBoardRepository>;
