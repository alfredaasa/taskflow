# TaskFlow

[![CI](https://github.com/alfredaasa/taskflow/actions/workflows/ci.yml/badge.svg)](https://github.com/alfredaasa/taskflow/actions/workflows/ci.yml)

A full-stack Kanban board. Create boards, organize work into columns, and drag cards between them.

## Features

- **Accounts:** register and log in with email and password. Passwords are hashed with scrypt and sessions use signed JWTs.
- **Boards:** each new board starts with *To do / In progress / Done* columns. The dashboard shows column and card counts.
- **Drag and drop:** move cards within a column or across columns with the mouse, touch, or keyboard (press Space to pick a card up and use the arrow keys to move it). The UI updates immediately and rolls back if the server rejects the move.
- **Inline editing:** click a board or column title to rename it.
- **Card details:** give a card a description and a due date. Overdue cards are highlighted.
- **Privacy:** every query is scoped to the owner, so other users' boards return `404` and their existence is never revealed.
- **Theme:** follows the system light or dark mode.

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Client   | React 19, TypeScript, Vite, React Router, TanStack Query, dnd-kit |
| Server   | Node.js, Express 5, TypeScript, Zod, jose (JWT) |
| Database | SQLite through the built-in [`node:sqlite`](https://nodejs.org/api/sqlite.html) module, with versioned SQL migrations |
| Testing  | Vitest, Supertest, Testing Library |
| CI       | GitHub Actions on Node 22, 24 and 26 |

## Getting started

You need **Node.js 22.22 or newer**.

```bash
git clone https://github.com/alfredaasa/taskflow.git
cd taskflow
npm install

# Configure the API
cp server/.env.example server/.env   # then set JWT_SECRET to a long random string

# Start the API (port 4000) and the client (port 5173) in two terminals
npm run dev:server
npm run dev:client
```

Open <http://localhost:5173> and create an account. The SQLite database is created automatically at `server/data/taskflow.db`.

### Scripts

Run these from the repository root. Each one covers both workspaces.

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm test`          | Run the server and client test suites |
| `npm run typecheck` | Type-check both packages        |
| `npm run build`     | Build both packages             |

## Project structure

```
taskflow/
├── client/                 React single-page app
│   └── src/
│       ├── api/            Typed fetch client and React Query hooks
│       ├── auth/           Auth context and route guards
│       ├── features/board/ Board canvas, columns, cards, drag and drop
│       ├── lib/            Pure helpers (card moves, date formatting)
│       └── pages/          Route-level components
└── server/                 Express REST API
    ├── src/
    │   ├── db/             Connection, migrations, ordering helpers
    │   ├── middleware/     Auth and error handling
    │   └── modules/        auth, boards (with columns), cards
    └── tests/              Integration tests against an in-memory database
```

## API

All endpoints except register and login require `Authorization: Bearer <token>`.

| Method   | Endpoint                     | Description |
| -------- | ---------------------------- | ----------- |
| `POST`   | `/api/auth/register`         | Create an account → `{ user, token }` |
| `POST`   | `/api/auth/login`            | Log in → `{ user, token }` |
| `GET`    | `/api/auth/me`               | Get the current user |
| `GET`    | `/api/boards`                | List your boards with counts |
| `POST`   | `/api/boards`                | Create a board, with default columns |
| `GET`    | `/api/boards/:id`            | Get a board with its columns and cards |
| `PATCH`  | `/api/boards/:id`            | Update the title or description |
| `DELETE` | `/api/boards/:id`            | Delete a board and everything on it |
| `POST`   | `/api/boards/:id/columns`    | Add a column |
| `PATCH`  | `/api/columns/:id`           | Rename a column or change its `position` |
| `DELETE` | `/api/columns/:id`           | Delete a column and its cards |
| `POST`   | `/api/cards`                 | Create a card: `{ columnId, title, description?, dueDate? }` |
| `PATCH`  | `/api/cards/:id`             | Update the title, description or due date (`null` clears the date) |
| `POST`   | `/api/cards/:id/move`        | Move a card: `{ columnId, position }` |
| `DELETE` | `/api/cards/:id`             | Delete a card |

Errors come back as `{ "error": string, "details"?: [{ path, message }] }`.

## Design notes

- **Ordering:** columns and cards store a dense integer `position`. Each move rewrites the affected positions inside a single transaction, so the order always matches the array the client sees. It also keeps the client's optimistic update (`client/src/lib/board.ts`) identical to the server's logic.
- **No ORM:** the schema is small, so plain SQL with typed repositories keeps queries explicit and the dependency list short. Migrations live in `server/src/db/migrations.ts` and run on startup.
- **Testable app factory:** `createApp(db)` takes the database as a parameter, so each test file gets its own isolated in-memory SQLite instance.

## License

[MIT](LICENSE)
