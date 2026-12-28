import { randomUUID } from "node:crypto";
import type { Db } from "../../db/index.js";
import { transaction } from "../../db/index.js";
import { insertAt, orderedIds, writePositions } from "../../db/positions.js";
import { type Card, cardColumns } from "../boards/repository.js";

export interface CardWithBoard extends Card {
  boardId: string;
}

export interface CardInput {
  title: string;
  description?: string;
  dueDate?: string | null;
}

export function createCardRepository(db: Db) {
  const findCard = (id: string, ownerId: string): CardWithBoard | undefined =>
    db
      .prepare(
        `SELECT ${cardColumns}, c.board_id AS boardId FROM cards k
         JOIN columns c ON c.id = k.column_id
         JOIN boards b ON b.id = c.board_id
         WHERE k.id = ? AND b.owner_id = ?`,
      )
      .get(id, ownerId) as CardWithBoard | undefined;

  const getCard = (id: string): Card =>
    db.prepare(`SELECT ${cardColumns} FROM cards k WHERE k.id = ?`).get(id) as unknown as Card;

  const touchBoard = (boardId: string) =>
    db
      .prepare("UPDATE boards SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?")
      .run(boardId);

  return {
    findCard,

    createCard(columnId: string, boardId: string, input: CardInput): Card {
      const id = randomUUID();
      const position = orderedIds(db, "cards", "column_id", columnId).length;
      transaction(db, () => {
        db.prepare(
          `INSERT INTO cards (id, column_id, title, description, position, due_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
        ).run(id, columnId, input.title, input.description ?? "", position, input.dueDate ?? null);
        touchBoard(boardId);
      });
      return getCard(id);
    },

    updateCard(card: CardWithBoard, input: Partial<CardInput>): Card {
      transaction(db, () => {
        db.prepare(
          `UPDATE cards SET title = ?, description = ?, due_date = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`,
        ).run(
          input.title ?? card.title,
          input.description ?? card.description,
          input.dueDate === undefined ? card.dueDate : input.dueDate,
          card.id,
        );
        touchBoard(card.boardId);
      });
      return getCard(card.id);
    },

    /** Moves a card to `position` within `toColumnId`, re-numbering both columns. */
    moveCard(card: CardWithBoard, toColumnId: string, position: number): Card {
      transaction(db, () => {
        if (toColumnId !== card.columnId) {
          db.prepare(
            `UPDATE cards SET column_id = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             WHERE id = ?`,
          ).run(toColumnId, card.id);
          writePositions(db, "cards", orderedIds(db, "cards", "column_id", card.columnId));
        }
        const target = orderedIds(db, "cards", "column_id", toColumnId);
        writePositions(db, "cards", insertAt(target, card.id, position));
        touchBoard(card.boardId);
      });
      return getCard(card.id);
    },

    deleteCard(card: CardWithBoard): void {
      transaction(db, () => {
        db.prepare("DELETE FROM cards WHERE id = ?").run(card.id);
        writePositions(db, "cards", orderedIds(db, "cards", "column_id", card.columnId));
        touchBoard(card.boardId);
      });
    },
  };
}
