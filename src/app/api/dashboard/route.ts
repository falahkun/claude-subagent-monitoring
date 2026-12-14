import { apiRoute, jsonOk } from "@/lib/http";
import { getDashboardData } from "@/features/dashboard/server/dashboard";
import { requireUser } from "@/features/access/server/guards";

export const GET = apiRoute("GET /api/dashboard", async () => {
  const user = await requireUser();
  const data = await getDashboardData(user.id);
  return jsonOk(data);
});
