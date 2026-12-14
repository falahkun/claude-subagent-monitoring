import type { Metadata } from "next";
import { getSessionUser } from "@/lib/session";
import { DashboardHome } from "@/features/dashboard/components/dashboard-home";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await getSessionUser();
  return <DashboardHome name={user?.name ?? "operator"} />;
}
