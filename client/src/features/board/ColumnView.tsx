import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { type FormEvent, useState } from "react";
import type { BoardMutations } from "../../api/board-mutations";
import type { BoardDetail, Card } from "../../api/types";
import { InlineEdit } from "../../components/InlineEdit";
import { SortableCard } from "./CardItem";

interface Props {
  column: BoardDetail["columns"][number];
  mutations: BoardMutations;
  onOpenCard(card: Card): void;
}

export function ColumnView({ column, mutations, onOpenCard }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: "column" } });

  function handleDelete() {
    const message =
      column.cards.length > 0
        ? `Delete "${column.title}" and its ${column.cards.length} card(s)?`
        : `Delete "${column.title}"?`;
    if (window.confirm(message)) mutations.deleteColumn.mutate(column.id);
  }

  return (
    <section className={`column ${isOver ? "is-over" : ""}`} aria-label={column.title}>
      <header className="column-header">
        <InlineEdit
          value={column.title}
          label="Column title"
          className="column-title"
          onSave={(title) => mutations.updateColumn.mutate({ id: column.id, title })}
        />
        <span className="column-count">{column.cards.length}</span>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={handleDelete}
          aria-label={`Delete column ${column.title}`}
        >
          ✕
        </button>
      </header>

      <SortableContext items={column.cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="card-list">
          {column.cards.map((card) => (
            <SortableCard key={card.id} card={card} onOpen={onOpenCard} />
          ))}
        </ul>
      </SortableContext>

      <AddCardForm columnId={column.id} mutations={mutations} />
    </section>
  );
}

function AddCardForm({ columnId, mutations }: { columnId: string; mutations: BoardMutations }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    mutations.addCard.mutate({ columnId, title: trimmed });
    setTitle("");
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-ghost add-card" onClick={() => setOpen(true)}>
        + Add card
      </button>
    );
  }

  return (
    <form className="add-card-form" onSubmit={handleSubmit}>
      <textarea
        className="textarea"
        aria-label="Card title"
        placeholder="What needs doing?"
        autoFocus
        rows={2}
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
          if (e.key === "Escape") setOpen(false);
        }}
      />
      <div className="add-card-actions">
        <button type="submit" className="btn btn-primary">
          Add
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
