"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { apiPost } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import { toast } from "@/components/ui/toast-store";
import { useProjectUiStore } from "@/features/projects/hooks/use-project-ui-store";

type RealtimeToken = { token: string; expiresAt: number };

export function useProjectRealtime(projectId: string, enabled = true) {
  const queryClient = useQueryClient();
  const setRealtimeStatus = useProjectUiStore(
    (state) => state.setRealtimeStatus,
  );
  const markEvent = useProjectUiStore((state) => state.markEvent);

  useEffect(() => {
    if (!enabled || !projectId) return;
    let cancelled = false;
    let socket: Socket | undefined;
    let debounce: number | undefined;

    async function connect() {
      setRealtimeStatus("connecting");
      try {
        const { token } = await apiPost<RealtimeToken>(
          endpoints.realtimeToken(projectId),
          {},
        );
        if (cancelled) return;
        socket = io({
          path: "/api/socket",
          auth: { token },
          transports: ["websocket", "polling"],
          reconnectionDelayMax: 8_000,
        });

        socket.on("connect", () => setRealtimeStatus("live"));
        socket.on("disconnect", () => setRealtimeStatus("offline"));
        socket.on("connect_error", () => setRealtimeStatus("offline"));

        const refresh = () => {
          markEvent();
          window.clearTimeout(debounce);
          debounce = window.setTimeout(() => {
            void queryClient.invalidateQueries({
              queryKey: ["board", projectId],
            });
            void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          }, 140);
        };

        socket.onAny((event: string, payload?: { name?: string }) => {
          if (event === "realtime.ready") {
            setRealtimeStatus("live");
            return;
          }
          if (event === "agent.connected" && payload?.name) {
            toast(`${payload.name} joined the floor`, "success");
          }
          if (event === "agent.fired" && payload?.name) {
            toast(`${payload.name} fired from the floor`, "info");
          }
          if (event === "task.completed") {
            toast("Task completed on the board", "success");
          }
          refresh();
        });
      } catch {
        if (!cancelled) setRealtimeStatus("offline");
      }
    }

    void connect();

    return () => {
      cancelled = true;
      window.clearTimeout(debounce);
      socket?.disconnect();
      setRealtimeStatus("offline");
    };
  }, [
    enabled,
    markEvent,
    projectId,
    queryClient,
    setRealtimeStatus,
  ]);
}
