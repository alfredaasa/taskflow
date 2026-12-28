import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../db/index.js";
import { HttpError } from "../../lib/errors.js";
import { currentUserId, requireAuth } from "../../middleware/auth.js";
import { createBoardRepository } from "../boards/repository.js";
import { createCardRepository } from "./repository.js";

const title = z.string().trim().min(1, "Title is required").max(200);
const description = z.string().trim().max(5000);
const dueDate = z.iso.date("Due date must be in YYYY-MM-DD format").nullable();

const createCardSchema = z.object({
  columnId: z.string().min(1),
  title,
  description: description.optional(),
  dueDate: dueDate.optional(),
});

const updateCardSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    dueDate: dueDate.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Provide at least one field to update");

const moveCardSchema = z.object({
  columnId: z.string().min(1),
  position: z.number().int().min(0),
});

/** Routes mounted at /api/cards. */
export function createCardRouter(db: Db) {
  const router = Router();
  const boards = createBoardRepository(db);
  const cards = createCardRepository(db);

  router.use(requireAuth);

  router.post("/", (req, res) => {
    const { columnId, ...input } = createCardSchema.parse(req.body);
    const column = boards.findColumn(columnId, currentUserId(req));
    if (!column) throw HttpError.notFound("Column not found");

    res.status(201).json({ card: cards.createCard(column.id, column.boardId, input) });
  });

  router.patch("/:cardId", (req, res) => {
    const input = updateCardSchema.parse(req.body);
    const card = cards.findCard(req.params.cardId, currentUserId(req));
    if (!card) throw HttpError.notFound("Card not found");

    res.json({ card: cards.updateCard(card, input) });
  });

  router.post("/:cardId/move", (req, res) => {
    const input = moveCardSchema.parse(req.body);
    const userId = currentUserId(req);

    const card = cards.findCard(req.params.cardId, userId);
    if (!card) throw HttpError.notFound("Card not found");

    const target = boards.findColumn(input.columnId, userId);
    if (!target) throw HttpError.notFound("Column not found");
    if (target.boardId !== card.boardId) {
      throw HttpError.badRequest("Cards can only be moved within the same board");
    }

    res.json({ card: cards.moveCard(card, target.id, input.position) });
  });

  router.delete("/:cardId", (req, res) => {
    const card = cards.findCard(req.params.cardId, currentUserId(req));
    if (!card) throw HttpError.notFound("Card not found");

    cards.deleteCard(card);
    res.status(204).end();
  });

  return router;
}
