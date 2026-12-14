"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import type { DashboardData } from "@/features/dashboard/types";

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiGet<DashboardData>(endpoints.dashboard),
    refetchInterval: 60_000,
  });
}
