import { randomUUID } from "node:crypto";
import type { Db } from "../../db/index.js";

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface UserRow extends User {
  passwordHash: string;
}

const columns = `id, email, name, password_hash AS passwordHash, created_at AS createdAt`;

export function createUserRepository(db: Db) {
  return {
    findByEmail(email: string): UserRow | undefined {
      return db.prepare(`SELECT ${columns} FROM users WHERE email = ?`).get(email) as
        | UserRow
        | undefined;
    },

    findById(id: string): User | undefined {
      const row = db.prepare(`SELECT ${columns} FROM users WHERE id = ?`).get(id) as
        | UserRow
        | undefined;
      return row && toPublic(row);
    },

    create(input: { email: string; name: string; passwordHash: string }): User {
      const id = randomUUID();
      db.prepare("INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)").run(
        id,
        input.email,
        input.name,
        input.passwordHash,
      );
      return this.findById(id)!;
    },
  };
}

export function toPublic({ passwordHash: _passwordHash, ...user }: UserRow): User {
  return user;
}

export type UserRepository = ReturnType<typeof createUserRepository>;
