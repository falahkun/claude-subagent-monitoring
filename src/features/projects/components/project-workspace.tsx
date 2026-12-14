"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  Columns3,
  LayoutDashboard,
  ListChecks,
  MonitorPlay,
  Plus,
  Radio,
  Settings2,
  Users,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { relativeTime } from "@/utils/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBoard } from "@/features/projects/hooks/use-board";
import {
  useProjectUiStore,
  type ProjectTab,
} from "@/features/projects/hooks/use-project-ui-store";
import { useProjectRealtime } from "@/features/realtime/hooks/use-project-realtime";
import { OfficeStage } from "@/features/workspace/components/office-stage";
import { KanbanBoard } from "@/features/kanban/components/kanban-board";
import { KanbanDrawer } from "@/features/kanban/components/kanban-drawer";
import { NewTaskDialog } from "@/features/kanban/components/new-task-dialog";
import { TaskDialog } from "@/features/kanban/components/task-dialog";
import { ProjectOverview } from "@/features/projects/components/project-overview";
import { ProjectSetup } from "@/features/projects/components/project-setup";
import { MAX_AGENTS } from "@/features/agents/constants";
import {
  useCreateTask,
  useDeleteTask,
  useUpdateStep,
  useUpdateTask,
  type NewTaskInput,
} from "@/features/tasks/hooks/use-task-mutations";
import { useFireAgent } from "@/features/agents/hooks/use-agent-mutations";
import type { TaskStatus } from "@/features/tasks/types";
import type { BoardData } from "@/features/projects/types";

const tabs: Array<{
  id: ProjectTab;
  label: string;
  icon: typeof MonitorPlay;
}> = [
  { id: "office", label: "Office", icon: MonitorPlay },
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "setup", label: "Setup", icon: Settings2 },
];

export function ProjectWorkspace({ initialData }: { initialData: BoardData }) {
  const projectId = initialData.project.id;
  const searchParams = useSearchParams();
  const tab = useProjectUiStore((state) => state.tab);
  const setTab = useProjectUiStore((state) => state.setTab);
  const selectedAgentId = useProjectUiStore((state) => state.selectedAgentId);
  const selectAgent = useProjectUiStore((state) => state.selectAgent);
  const selectedTaskId = useProjectUiStore((state) => state.selectedTaskId);
  const selectTask = useProjectUiStore((state) => state.selectTask);
  const taskDialogOpen = useProjectUiStore((state) => state.taskDialogOpen);
  const setTaskDialogOpen = useProjectUiStore(
    (state) => state.setTaskDialogOpen,
  );
  const boardExpanded = useProjectUiStore((state) => state.boardExpanded);
  const toggleBoard = useProjectUiStore((state) => state.toggleBoard);
  const setBoardExpanded = useProjectUiStore((state) => state.setBoardExpanded);
  const boardWidthVw = useProjectUiStore((state) => state.boardWidthVw);
  const setBoardWidthVw = useProjectUiStore((state) => state.setBoardWidthVw);
  const hydrateBoardWidth = useProjectUiStore(
    (state) => state.hydrateBoardWidth,
  );
  const realtimeStatus = useProjectUiStore((state) => state.realtimeStatus);
  const lastEventAt = useProjectUiStore((state) => state.lastEventAt);
  const reset = useProjectUiStore((state) => state.reset);

  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useBoard(
    projectId,
    initialData,
  );
  useProjectRealtime(projectId, Boolean(data));

  const createTask = useCreateTask(projectId);
  const updateTask = useUpdateTask(projectId);
  const deleteTask = useDeleteTask(projectId);
  const updateStep = useUpdateStep(projectId);
  const fireAgent = useFireAgent(projectId);

  useEffect(() => {
    hydrateBoardWidth();
  }, [hydrateBoardWidth]);
  useEffect(() => {
    const queryTab = searchParams.get("tab");
    if (queryTab === "office" || queryTab === "overview" || queryTab === "setup") {
      setTab(queryTab);
    }
  }, [searchParams, setTab]);

  useEffect(() => {
    return () => reset();
  }, [projectId, reset]);

  const board = data ?? initialData;
  const selectedTask = useMemo(
    () => board.tasks.find((task) => task.id === selectedTaskId) ?? null,
    [board.tasks, selectedTaskId],
  );

  async function createNewTask(input: NewTaskInput) {
    await createTask.mutateAsync(input);
  }

  function moveTask(taskId: string, status: TaskStatus) {
    updateTask.mutate({ taskId, patch: { status } });
  }
  function handleFireAgent(agentId: string) {
    fireAgent.mutate(
      { agentId },
      {
        onSuccess: () => {
          if (selectedAgentId === agentId) selectAgent(null);
        },
      },
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-pixel text-[10px] text-coral">STATION OFFLINE</p>
        <p className="mt-4 font-mono text-[11px] leading-6 text-muted">
          The board could not be loaded. It may have been deleted, or you may no
          longer have access.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
          <Link href="/dashboard">
            <Button variant="ghost">Back to stations</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-ink-950/60 px-4 py-4 backdrop-blur sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.16em] text-dim transition hover:text-fog"
            >
              <ArrowLeft className="size-3" /> all stations
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-[26px] font-bold leading-none tracking-[-0.04em] text-fog sm:text-[32px]">
                {board.project.name}
              </h1>
              <Badge
                tone={
                  realtimeStatus === "live"
                    ? "lime"
                    : realtimeStatus === "connecting"
                      ? "amber"
                      : "coral"
                }
              >
                <Radio className="size-2.5" /> {realtimeStatus}
              </Badge>
              {!board.isOwner && <Badge tone="amber">read-only</Badge>}
            </div>
            <p className="mt-2 max-w-2xl truncate font-mono text-[10px] leading-5 text-muted">
              {board.project.description || "No description yet."}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[8px] uppercase tracking-[0.1em] text-dim">
              <span className="flex items-center gap-1">
                <Bot className="size-3 text-cyan" />
                {board.stats.onlineAgents}/{board.stats.totalAgents} agents
              </span>
              <span className="flex items-center gap-1">
                <ListChecks className="size-3 text-lime" />
                {board.stats.done}/{board.stats.totalTasks} tasks done
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3 text-violet" />
                {board.stats.totalSteps} steps
              </span>
              {lastEventAt && (
                <span className="text-dim/80">
                  last event {relativeTime(new Date(lastEventAt))}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setTab("setup")}
              icon={<Settings2 className="size-3.5" />}
            >
              Connect
            </Button>
            {!board.isOwner ? null : (
              <Button
                onClick={() => setNewTaskOpen(true)}
                icon={<Plus className="size-4" />}
              >
                New task
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-1 border-t border-line pt-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition",
                tab === item.id
                  ? "border-lime/50 bg-lime/10 text-lime"
                  : "border-transparent text-muted hover:bg-surface-2 hover:text-fog",
              )}
              aria-current={tab === item.id ? "page" : undefined}
            >
              <item.icon className="size-3.5" />
              {item.label}
            </button>
          ))}
          <span className="ml-auto hidden font-mono text-[8px] uppercase tracking-[0.12em] text-dim sm:block">
            desk {board.agents.length}/{MAX_AGENTS} occupied
          </span>
        </div>
      </header>

      <main className="flex-1 px-3 py-3 sm:px-4 lg:px-5">
        {isLoading && !data ? (
          <Skeleton className="h-[calc(100vh-215px)] min-h-[520px]" />
        ) : tab === "overview" ? (
          <ProjectOverview
            board={board}
            onFireAgent={handleFireAgent}
            firingAgentId={
              fireAgent.isPending ? fireAgent.variables?.agentId ?? null : null
            }
          />
        ) : tab === "setup" ? (
          <ProjectSetup board={board} />
        ) : (
          <OfficeStage
            board={board}
            selectedAgentId={selectedAgentId}
            onSelectAgent={(agentId) =>
              selectAgent(selectedAgentId === agentId ? null : agentId)
            }
            onOpenSetup={() => setTab("setup")}
            onFireAgent={handleFireAgent}
            firingAgentId={
              fireAgent.isPending ? fireAgent.variables?.agentId ?? null : null
            }
          />
        )}
      </main>

      {!boardExpanded && (
        <button
          type="button"
          onClick={toggleBoard}
          aria-label="Open kanban board"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 border border-lime/60 bg-ink-950/95 px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-lime shadow-[4px_4px_0_#000] backdrop-blur transition hover:-translate-y-0.5 hover:border-lime hover:bg-lime hover:text-ink-950"
        >
          <Columns3 className="size-3.5" />
          <span>Kanban</span>
          <span className="border border-current/30 bg-current/10 px-1.5 py-0.5 text-[9px]">
            {board.tasks.length}
          </span>
        </button>
      )}

      <NewTaskDialog
        open={newTaskOpen}
        onOpenChange={setNewTaskOpen}
        onSubmit={createNewTask}
        submitting={createTask.isPending}
      />

      <TaskDialog
        open={taskDialogOpen && Boolean(selectedTask)}
        onOpenChange={(open) => {
          setTaskDialogOpen(open);
          if (!open) selectTask(null);
        }}
        task={selectedTask}
        agents={board.agents}
        readOnly={!board.isOwner}
        updating={updateTask.isPending || updateStep.isPending}
        deleting={deleteTask.isPending}
        onUpdate={(patch) =>
          selectedTask &&
          updateTask.mutate({ taskId: selectedTask.id, patch })
        }
        onDelete={() => {
          if (!selectedTask) return;
          deleteTask.mutate(selectedTask.id, {
            onSuccess: () => {
              selectTask(null);
              setTaskDialogOpen(false);
            },
          });
        }}
        onToggleStep={(stepId, status) => {
          if (!selectedTask) return;
          updateStep.mutate({
            taskId: selectedTask.id,
            stepId,
            status,
          });
        }}
      />

      <KanbanDrawer
        open={boardExpanded}
        onClose={() => setBoardExpanded(false)}
        widthVw={boardWidthVw}
        onWidthChange={setBoardWidthVw}
        title={board.project.name}
        subtitle={`${board.stats.totalTasks} tasks · drag edge to resize`}
      >
        <KanbanBoard
          tasks={board.tasks}
          onOpenTask={(taskId) => {
            selectTask(taskId);
            setTaskDialogOpen(true);
          }}
          onNewTask={() => setNewTaskOpen(true)}
          onMoveTask={moveTask}
          readOnly={!board.isOwner}
        />
      </KanbanDrawer>
    </div>
  );
}
