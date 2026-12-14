"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import { toast } from "@/components/ui/toast-store";
import type { ProjectSummary } from "@/features/projects/types";

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: () => apiGet<{ projects: ProjectSummary[] }>(endpoints.projects),
  });
}

export type CreateProjectInput = { name: string; description: string };

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      apiPost<{
        project: {
          id: string;
          name: string;
          description: string;
          createdAt: string;
        };
        secretKey: string;
      }>(endpoints.projects, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast("Station created", "success");
    },
    onError: (error) => {
      toast(error instanceof Error ? error.message : "Could not create station", "error");
    },
  });
}
