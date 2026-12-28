import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Card } from "../../api/types";
import { formatDueDate, isOverdue } from "../../lib/format";

interface Props {
  card: Card;
  onOpen(card: Card): void;
}

export function SortableCard({ card, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card" },
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card-item ${isDragging ? "is-placeholder" : ""}`}
      {...attributes}
      {...listeners}
      aria-roledescription="draggable card"
      onClick={() => onOpen(card)}
      onKeyDown={(event) => {
        listeners?.onKeyDown?.(event);
        if (event.key === "Enter" && !isDragging) onOpen(card);
      }}
    >
      <CardContent card={card} />
    </li>
  );
}

export function CardContent({ card }: { card: Card }) {
  return (
    <>
      <p className="card-title">{card.title}</p>
      {(card.description || card.dueDate) && (
        <div className="card-meta">
          {card.description && (
            <span className="card-badge" title="Has description">
              ≡
            </span>
          )}
          {card.dueDate && (
            <span className={`card-badge ${isOverdue(card.dueDate) ? "is-overdue" : ""}`}>
              Due {formatDueDate(card.dueDate)}
            </span>
          )}
        </div>
      )}
    </>
  );
}
