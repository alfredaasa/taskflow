import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Board, BoardDetail, BoardSummary } from "./types";

export const boardKeys = {
  all: ["boards"] as const,
  detail: (id: string) => ["boards", id] as const,
};

export function useBoards() {
  return useQuery({
    queryKey: boardKeys.all,
    queryFn: async () => (await api<{ boards: BoardSummary[] }>("GET", "/boards")).boards,
  });
}

export function useBoard(id: string) {
  return useQuery({
    queryKey: boardKeys.detail(id),
    queryFn: async () => (await api<{ board: BoardDetail }>("GET", `/boards/${id}`)).board,
  });
}

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; description?: string }) =>
      (await api<{ board: Board }>("POST", "/boards", input)).board,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardKeys.all }),
  });
}

export function useUpdateBoard(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title?: string; description?: string }) =>
      (await api<{ board: Board }>("PATCH", `/boards/${id}`, input)).board,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardKeys.all }),
  });
}

export function useDeleteBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>("DELETE", `/boards/${id}`),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<BoardSummary[]>(boardKeys.all, (boards) =>
        boards?.filter((board) => board.id !== id),
      );
      queryClient.removeQueries({ queryKey: boardKeys.detail(id) });
    },
  });
}
