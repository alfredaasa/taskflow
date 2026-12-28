import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { type FormEvent, useState } from "react";
import type { BoardMutations } from "../../api/board-mutations";
import type { BoardDetail, Card } from "../../api/types";
import { locateCard, moveCard } from "../../lib/board";
import { CardContent } from "./CardItem";
import { ColumnView } from "./ColumnView";

interface Props {
  board: BoardDetail;
  mutations: BoardMutations;
  onOpenCard(card: Card): void;
}

/**
 * Renders the columns and handles drag-and-drop. While a drag is in progress the
 * board is rendered from a local draft so cards can hop between columns; on drop
 * the final location is sent to the API (which updates the cache optimistically).
 */
export function BoardCanvas({ board, mutations, onOpenCard }: Props) {
  const [draft, setDraft] = useState<BoardDetail | null>(null);
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [origin, setOrigin] = useState<{ columnId: string; index: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Space picks a card up; Enter is left free to open the card.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const current = draft ?? board;

  /** Resolves a droppable id (a card or a column) to a target column + index. */
  function resolveTarget(state: BoardDetail, overId: string) {
    const column = state.columns.find((c) => c.id === overId);
    if (column) return { columnId: column.id, index: column.cards.length };
    return locateCard(state, overId);
  }

  function handleDragStart({ active }: DragStartEvent) {
    const location = locateCard(board, String(active.id));
    if (!location) return;
    const column = board.columns.find((c) => c.id === location.columnId)!;
    setActiveCard(column.cards[location.index]);
    setOrigin(location);
    setDraft(board);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || !draft) return;
    const from = locateCard(draft, String(active.id));
    const to = resolveTarget(draft, String(over.id));
    // Only hop columns here; same-column reordering is animated by dnd-kit and applied on drop.
    if (!from || !to || from.columnId === to.columnId) return;
    setDraft(moveCard(draft, String(active.id), to.columnId, to.index));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const cardId = String(active.id);
    const state = draft;
    reset();
    if (!over || !state || !origin) return;

    const to = resolveTarget(state, String(over.id));
    if (!to) return;

    const final = moveCard(state, cardId, to.columnId, to.index);
    const location = locateCard(final, cardId)!;
    if (location.columnId === origin.columnId && location.index === origin.index) return;

    mutations.moveCard.mutate({ cardId, columnId: location.columnId, index: location.index });
  }

  function reset() {
    setDraft(null);
    setActiveCard(null);
    setOrigin(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={reset}
    >
      <div className="board-canvas">
        {current.columns.map((column) => (
          <ColumnView key={column.id} column={column} mutations={mutations} onOpenCard={onOpenCard} />
        ))}
        <AddColumnForm mutations={mutations} />
      </div>

      <DragOverlay>
        {activeCard && (
          <div className="card-item is-overlay">
            <CardContent card={activeCard} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function AddColumnForm({ mutations }: { mutations: BoardMutations }) {
  const [title, setTitle] = useState("");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    mutations.addColumn.mutate(trimmed, { onSuccess: () => setTitle("") });
  }

  return (
    <form className="column add-column" onSubmit={handleSubmit}>
      <label htmlFor="new-column-title" className="visually-hidden">
        New column title
      </label>
      <input
        id="new-column-title"
        className="input"
        placeholder="+ Add a column"
        maxLength={120}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      {title.trim() && (
        <button type="submit" className="btn btn-primary">
          Add column
        </button>
      )}
    </form>
  );
}
