import { useState } from "react";
import { Link, useParams } from "react-router";
import { useBoardMutations } from "../api/board-mutations";
import { useBoard, useUpdateBoard } from "../api/boards";
import { ApiError } from "../api/client";
import { InlineEdit } from "../components/InlineEdit";
import { BoardCanvas } from "../features/board/BoardCanvas";
import { CardDialog } from "../features/board/CardDialog";

export function BoardPage() {
  const { boardId = "" } = useParams();
  const { data: board, isPending, error } = useBoard(boardId);
  const mutations = useBoardMutations(boardId);
  const updateBoard = useUpdateBoard(boardId);
  const [openCardId, setOpenCardId] = useState<string | null>(null);

  if (isPending) {
    return <div className="centered">Loading board…</div>;
  }

  if (error || !board) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <main className="centered">
        <div style={{ textAlign: "center" }}>
          <h1>{notFound ? "Board not found" : "Could not load this board"}</h1>
          <p>
            <Link to="/">Back to your boards</Link>
          </p>
        </div>
      </main>
    );
  }

  // Look the card up on every render so the dialog reflects the latest server data.
  const openColumn = board.columns.find((c) => c.cards.some((card) => card.id === openCardId));
  const openCard = openColumn?.cards.find((card) => card.id === openCardId);

  return (
    <main className="board-page">
      <div className="board-header">
        <Link to="/" className="muted back-link">
          ← Boards
        </Link>
        <InlineEdit
          value={board.title}
          label="Board title"
          className="board-title"
          onSave={(title) => updateBoard.mutate({ title })}
        />
      </div>

      <BoardCanvas board={board} mutations={mutations} onOpenCard={(card) => setOpenCardId(card.id)} />

      {openCard && openColumn && (
        <CardDialog
          key={openCard.id}
          card={openCard}
          columnTitle={openColumn.title}
          mutations={mutations}
          onClose={() => setOpenCardId(null)}
        />
      )}
    </main>
  );
}
