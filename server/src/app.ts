import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import type { Db } from "./db/index.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { createAuthRouter } from "./modules/auth/routes.js";
import { createBoardRouter, createColumnRouter } from "./modules/boards/routes.js";
import { createCardRouter } from "./modules/cards/routes.js";

export function createApp(db: Db) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.CLIENT_ORIGIN }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    db.prepare("SELECT 1").get();
    res.json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(db));
  app.use("/api/boards", createBoardRouter(db));
  app.use("/api/columns", createColumnRouter(db));
  app.use("/api/cards", createCardRouter(db));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
