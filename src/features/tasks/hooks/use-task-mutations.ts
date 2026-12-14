"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiPatch, apiPost } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import { toast } from "@/components/ui/toast-store";
import type { BoardData } from "@/features/projects/types";
import type {
  TaskPriority,
  TaskStatus,
} from "@/features/tasks/types";

export type NewTaskInput = {
  title: string;
  description: string;
  priority: TaskPriority;
  steps: string[];
  status?: TaskStatus;
};

export function useCreateTask(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewTaskInput) =>
      apiPost<{ task: { id: string } }>(endpoints.projectTasks(projectId), {
        title: input.title,
        description: input.description,
        priority: input.priority,
        status: input.status ?? "backlog",
        steps: input.steps,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast("Task added to the board", "success");
    },
    onError: (error) => {
      toast(
        error instanceof Error ? error.message : "Could not create task",
        "error",
      );
    },
  });
}

export type TaskPatch = {
  status?: TaskStatus;
  priority?: TaskPriority;
  progress?: number;
  agentId?: string | null;
  title?: string;
  description?: string;
};

export function useUpdateTask(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, patch }: { taskId: string; patch: TaskPatch }) =>
      apiPatch<{ task: { id: string } }>(
        endpoints.projectTask(projectId, taskId),
        patch,
      ),
    onMutate: async ({ taskId, patch }) => {
      const key = ["board", projectId];
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<BoardData>(key);
      if (previous) {
        queryClient.setQueryData<BoardData>(key, {
          ...previous,
          tasks: previous.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  ...patch,
                  progress:
                    patch.status === "done"
                      ? 100
                      : (patch.progress ?? task.progress),
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["board", projectId], context.previous);
      }
      toast(
        error instanceof Error ? error.message : "Could not update task",
        "error",
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteTask(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) =>
      apiDelete<{ deleted: boolean }>(
        endpoints.projectTask(projectId, taskId),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["board", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast("Task deleted", "success");
    },
    onError: (error) => {
      toast(
        error instanceof Error ? error.message : "Could not delete task",
        "error",
      );
    },
  });
}

export function useUpdateStep(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      stepId,
      status,
    }: {
      taskId: string;
      stepId: string;
      status: "pending" | "done";
    }) =>
      apiPatch<{ step: { id: string } }>(
        `/api/projects/${projectId}/tasks/${taskId}/steps/${stepId}`,
        { status },
      ),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["board", projectId] });
    },
    onError: (error) => {
      toast(
        error instanceof Error ? error.message : "Could not update step",
        "error",
      );
    },
  });
}
