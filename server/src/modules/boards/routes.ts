import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../db/index.js";
import { HttpError } from "../../lib/errors.js";
import { currentUserId, requireAuth } from "../../middleware/auth.js";
import { createBoardRepository } from "./repository.js";

const title = z.string().trim().min(1, "Title is required").max(120);
const description = z.string().trim().max(2000);

const createBoardSchema = z.object({ title, description: description.optional() });
const updateBoardSchema = z
  .object({ title: title.optional(), description: description.optional() })
  .refine((v) => Object.keys(v).length > 0, "Provide at least one field to update");

const createColumnSchema = z.object({ title });
const updateColumnSchema = z
  .object({ title: title.optional(), position: z.number().int().min(0).optional() })
  .refine((v) => Object.keys(v).length > 0, "Provide at least one field to update");

/** Routes mounted at /api/boards. */
export function createBoardRouter(db: Db) {
  const router = Router();
  const boards = createBoardRepository(db);

  router.use(requireAuth);

  router.get("/", (req, res) => {
    res.json({ boards: boards.listBoards(currentUserId(req)) });
  });

  router.post("/", (req, res) => {
    const input = createBoardSchema.parse(req.body);
    const board = boards.createBoard(currentUserId(req), input);
    res.status(201).json({ board });
  });

  router.get("/:boardId", (req, res) => {
    const board = boards.getBoardDetail(req.params.boardId, currentUserId(req));
    if (!board) throw HttpError.notFound("Board not found");
    res.json({ board });
  });

  router.patch("/:boardId", (req, res) => {
    const input = updateBoardSchema.parse(req.body);
    const board = boards.updateBoard(req.params.boardId, currentUserId(req), input);
    if (!board) throw HttpError.notFound("Board not found");
    res.json({ board });
  });

  router.delete("/:boardId", (req, res) => {
    if (!boards.deleteBoard(req.params.boardId, currentUserId(req))) {
      throw HttpError.notFound("Board not found");
    }
    res.status(204).end();
  });

  router.post("/:boardId/columns", (req, res) => {
    const input = createColumnSchema.parse(req.body);
    const board = boards.findBoard(req.params.boardId, currentUserId(req));
    if (!board) throw HttpError.notFound("Board not found");
    res.status(201).json({ column: boards.createColumn(board.id, input.title) });
  });

  return router;
}

/** Routes mounted at /api/columns. */
export function createColumnRouter(db: Db) {
  const router = Router();
  const boards = createBoardRepository(db);

  router.use(requireAuth);

  router.patch("/:columnId", (req, res) => {
    const input = updateColumnSchema.parse(req.body);
    const column = boards.findColumn(req.params.columnId, currentUserId(req));
    if (!column) throw HttpError.notFound("Column not found");
    res.json({ column: boards.updateColumn(column, input) });
  });

  router.delete("/:columnId", (req, res) => {
    const column = boards.findColumn(req.params.columnId, currentUserId(req));
    if (!column) throw HttpError.notFound("Column not found");
    boards.deleteColumn(column);
    res.status(204).end();
  });

  return router;
}
