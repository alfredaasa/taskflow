import type { BoardDetail, Card } from "../api/types";

export interface CardLocation {
  columnId: string;
  index: number;
}

/** Where a card currently sits on the board, or null if it isn't there. */
export function locateCard(board: BoardDetail, cardId: string): CardLocation | null {
  for (const column of board.columns) {
    const index = column.cards.findIndex((card) => card.id === cardId);
    if (index !== -1) return { columnId: column.id, index };
  }
  return null;
}

/**
 * Returns a new board with the card moved to `index` within `toColumnId`.
 * Positions are re-numbered so they always match array order, mirroring the API.
 */
export function moveCard(
  board: BoardDetail,
  cardId: string,
  toColumnId: string,
  index: number,
): BoardDetail {
  const from = locateCard(board, cardId);
  if (!from || !board.columns.some((column) => column.id === toColumnId)) return board;

  const card = board.columns.find((c) => c.id === from.columnId)!.cards[from.index];
  const moved: Card = { ...card, columnId: toColumnId };

  const columns = board.columns.map((column) => {
    let cards = column.cards.filter((c) => c.id !== cardId);
    if (column.id === toColumnId) {
      const target = Math.max(0, Math.min(index, cards.length));
      cards = [...cards.slice(0, target), moved, ...cards.slice(target)];
    }
    if (column.id !== toColumnId && column.id !== from.columnId) {
      return column;
    }
    return { ...column, cards: cards.map((c, position) => ({ ...c, position })) };
  });

  return { ...board, columns };
}
