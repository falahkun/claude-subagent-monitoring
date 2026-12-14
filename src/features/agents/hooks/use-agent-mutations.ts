"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import { toast } from "@/components/ui/toast-store";
import type { BoardData } from "@/features/projects/types";

export function useFireAgent(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ agentId }: { agentId: string }) =>
      apiDelete<{ fired: boolean; agentId: string; name: string }>(
        endpoints.projectAgent(projectId, agentId),
      ),
    onMutate: async ({ agentId }) => {
      const key = ["board", projectId];
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<BoardData>(key);
      if (previous) {
        const target = previous.agents.find((agent) => agent.id === agentId);
        const nextAgents = previous.agents.filter(
          (agent) => agent.id !== agentId,
        );
        queryClient.setQueryData<BoardData>(key, {
          ...previous,
          agents: nextAgents,
          stats: {
            ...previous.stats,
            totalAgents: nextAgents.length,
            onlineAgents:
              target && target.online
                ? Math.max(0, previous.stats.onlineAgents - 1)
                : previous.stats.onlineAgents,
          },
        });
      }
      return { previous };
    },
    onSuccess: (data) => {
      toast(`${data.name} fired from the station`, "info");
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["board", projectId], context.previous);
      }
      toast(
        error instanceof Error ? error.message : "Could not fire agent",
        "error",
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
