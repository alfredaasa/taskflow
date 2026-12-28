import { type FormEvent, useState } from "react";
import { Link } from "react-router";
import { useBoards, useCreateBoard, useDeleteBoard } from "../api/boards";
import type { BoardSummary } from "../api/types";
import { pluralize, timeAgo } from "../lib/format";

export function BoardsPage() {
  const { data: boards, isPending, isError } = useBoards();

  return (
    <main className="page">
      <div className="page-heading">
        <h1>Your boards</h1>
      </div>

      <NewBoardForm />

      {isPending && <p className="muted">Loading boards…</p>}
      {isError && <p className="error-text">Could not load your boards.</p>}

      {boards && boards.length === 0 && (
        <div className="empty-state">
          <h2>No boards yet</h2>
          <p className="muted">Create your first board above to start planning.</p>
        </div>
      )}

      {boards && boards.length > 0 && (
        <ul className="board-grid">
          {boards.map((board) => (
            <BoardTile key={board.id} board={board} />
          ))}
        </ul>
      )}
    </main>
  );
}

function NewBoardForm() {
  const [title, setTitle] = useState("");
  const createBoard = useCreateBoard();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    createBoard.mutate({ title: trimmed }, { onSuccess: () => setTitle("") });
  }

  return (
    <form className="new-board" onSubmit={handleSubmit}>
      <label htmlFor="new-board-title" className="visually-hidden">
        New board title
      </label>
      <input
        id="new-board-title"
        className="input"
        placeholder="New board title, e.g. Product launch"
        value={title}
        maxLength={120}
        onChange={(e) => setTitle(e.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={createBoard.isPending}>
        Create board
      </button>
      {createBoard.isError && <p className="error-text">{createBoard.error.message}</p>}
    </form>
  );
}

function BoardTile({ board }: { board: BoardSummary }) {
  const deleteBoard = useDeleteBoard();

  function handleDelete() {
    if (window.confirm(`Delete "${board.title}" and all of its cards?`)) {
      deleteBoard.mutate(board.id);
    }
  }

  return (
    <li className="board-tile">
      <Link to={`/boards/${board.id}`} className="board-tile-link">
        <h2>{board.title}</h2>
        {board.description && <p className="muted board-tile-desc">{board.description}</p>}
        <p className="board-tile-meta muted">
          {pluralize(board.columnCount, "column")} · {pluralize(board.cardCount, "card")} ·
          updated {timeAgo(board.updatedAt)}
        </p>
      </Link>
      <button
        type="button"
        className="btn btn-ghost btn-danger board-tile-delete"
        onClick={handleDelete}
        disabled={deleteBoard.isPending}
        aria-label={`Delete board ${board.title}`}
      >
        Delete
      </button>
    </li>
  );
}
