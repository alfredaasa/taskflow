import { type FormEvent, useState } from "react";
import type { BoardMutations } from "../../api/board-mutations";
import type { Card } from "../../api/types";
import { Modal } from "../../components/Modal";

interface Props {
  card: Card;
  columnTitle: string;
  mutations: BoardMutations;
  onClose(): void;
}

export function CardDialog({ card, columnTitle, mutations, onClose }: Props) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [dueDate, setDueDate] = useState(card.dueDate ?? "");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    mutations.updateCard.mutate(
      { id: card.id, title: title.trim(), description, dueDate: dueDate || null },
      { onSuccess: onClose },
    );
  }

  function handleDelete() {
    if (window.confirm(`Delete "${card.title}"?`)) {
      mutations.deleteCard.mutate(card.id, { onSuccess: onClose });
    }
  }

  return (
    <Modal title="Edit card" onClose={onClose}>
      <p className="muted modal-subtitle">
        In <strong>{columnTitle}</strong>
      </p>
      <form className="card-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="card-title">Title</label>
          <input
            id="card-title"
            className="input"
            value={title}
            required
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="card-description">Description</label>
          <textarea
            id="card-description"
            className="textarea"
            rows={5}
            maxLength={5000}
            placeholder="Add more detail…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="card-due">Due date</label>
          <input
            id="card-due"
            type="date"
            className="input"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        {mutations.updateCard.isError && (
          <p className="error-text" role="alert">
            {mutations.updateCard.error.message}
          </p>
        )}

        <div className="card-form-actions">
          <button type="button" className="btn btn-ghost btn-danger" onClick={handleDelete}>
            Delete card
          </button>
          <div className="spacer" />
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={mutations.updateCard.isPending}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
