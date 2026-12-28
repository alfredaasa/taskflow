import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveCard } from "../lib/board";
import { boardKeys } from "./boards";
import { api } from "./client";
import type { BoardDetail, Card, Column } from "./types";

/** Mutations that change a single board. Each refetches the board when it settles. */
export function useBoardMutations(boardId: string) {
  const queryClient = useQueryClient();
  const key = boardKeys.detail(boardId);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: key }),
      queryClient.invalidateQueries({ queryKey: boardKeys.all, exact: true }),
    ]);

  const addColumn = useMutation({
    mutationFn: (title: string) =>
      api<{ column: Column }>("POST", `/boards/${boardId}/columns`, { title }),
    onSettled: refresh,
  });

  const updateColumn = useMutation({
    mutationFn: ({ id, ...input }: { id: string; title?: string; position?: number }) =>
      api<{ column: Column }>("PATCH", `/columns/${id}`, input),
    onSettled: refresh,
  });

  const deleteColumn = useMutation({
    mutationFn: (id: string) => api<void>("DELETE", `/columns/${id}`),
    onSettled: refresh,
  });

  const addCard = useMutation({
    mutationFn: (input: { columnId: string; title: string }) =>
      api<{ card: Card }>("POST", "/cards", input),
    onSettled: refresh,
  });

  const updateCard = useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      title?: string;
      description?: string;
      dueDate?: string | null;
    }) => api<{ card: Card }>("PATCH", `/cards/${id}`, input),
    onSettled: refresh,
  });

  const deleteCard = useMutation({
    mutationFn: (id: string) => api<void>("DELETE", `/cards/${id}`),
    onSettled: refresh,
  });

  /** Moves a card, updating the cached board immediately and rolling back on failure. */
  const moveCardMutation = useMutation({
    mutationFn: ({ cardId, columnId, index }: { cardId: string; columnId: string; index: number }) =>
      api<{ card: Card }>("POST", `/cards/${cardId}/move`, { columnId, position: index }),
    onMutate: async ({ cardId, columnId, index }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<BoardDetail>(key);
      if (previous) {
        queryClient.setQueryData(key, moveCard(previous, cardId, columnId, index));
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: refresh,
  });

  return {
    addColumn,
    updateColumn,
    deleteColumn,
    addCard,
    updateCard,
    deleteCard,
    moveCard: moveCardMutation,
  };
}

export type BoardMutations = ReturnType<typeof useBoardMutations>;
