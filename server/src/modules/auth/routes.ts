import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "../../config.js";
import type { Db } from "../../db/index.js";
import { HttpError } from "../../lib/errors.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { signAccessToken } from "../../lib/tokens.js";
import { currentUserId, requireAuth } from "../../middleware/auth.js";
import { createUserRepository, toPublic } from "../users/repository.js";

const registerSchema = z.object({
  email: z.email().trim().toLowerCase(),
  name: z.string().trim().min(1).max(80),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

export function createAuthRouter(db: Db) {
  const router = Router();
  const users = createUserRepository(db);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => config.NODE_ENV === "test",
    message: { error: "Too many attempts, please try again later" },
  });

  router.post("/register", authLimiter, async (req, res) => {
    const input = registerSchema.parse(req.body);

    if (users.findByEmail(input.email)) {
      throw HttpError.conflict("An account with this email already exists");
    }

    const user = users.create({
      email: input.email,
      name: input.name,
      passwordHash: await hashPassword(input.password),
    });

    res.status(201).json({ user, token: await signAccessToken(user.id) });
  });

  router.post("/login", authLimiter, async (req, res) => {
    const input = loginSchema.parse(req.body);
    const row = users.findByEmail(input.email);

    if (!row || !(await verifyPassword(input.password, row.passwordHash))) {
      throw HttpError.unauthorized("Invalid email or password");
    }

    res.json({ user: toPublic(row), token: await signAccessToken(row.id) });
  });

  router.get("/me", requireAuth, (req, res) => {
    const user = users.findById(currentUserId(req));
    if (!user) {
      throw HttpError.unauthorized("Account no longer exists");
    }
    res.json({ user });
  });

  return router;
}
