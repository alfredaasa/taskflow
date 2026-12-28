export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Board {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardSummary extends Board {
  columnCount: number;
  cardCount: number;
}

export interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string;
  position: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: string;
  boardId: string;
  title: string;
  position: number;
}

export interface BoardDetail extends Board {
  columns: (Column & { cards: Card[] })[];
}
