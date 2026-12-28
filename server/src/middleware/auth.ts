import type { Request, RequestHandler } from "express";
import { HttpError } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/tokens.js";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/** Rejects the request unless it carries a valid `Authorization: Bearer <token>` header. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) {
    throw HttpError.unauthorized();
  }

  const userId = await verifyAccessToken(token);
  if (!userId) {
    throw HttpError.unauthorized("Invalid or expired token");
  }

  req.userId = userId;
  next();
};

/** Returns the authenticated user's id. Only call after `requireAuth`. */
export function currentUserId(req: Request): string {
  if (!req.userId) {
    throw HttpError.unauthorized();
  }
  return req.userId;
}
