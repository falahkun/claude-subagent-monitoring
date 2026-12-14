import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdmin } from "@/lib/session";
import { getAdminOverview } from "@/features/admin/server/admin-service";
import { AdminDashboard } from "@/features/admin/components/admin-dashboard";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user)) notFound();

  const overview = await getAdminOverview();
  return <AdminDashboard initialData={overview} />;
}
