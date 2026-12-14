"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import type { BoardData } from "@/features/projects/types";

export function useBoard(projectId: string, initialData?: BoardData) {
  return useQuery({
    queryKey: ["board", projectId],
    queryFn: () => apiGet<BoardData>(endpoints.board(projectId)),
    enabled: Boolean(projectId),
    refetchInterval: 30_000,
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
  });
}
