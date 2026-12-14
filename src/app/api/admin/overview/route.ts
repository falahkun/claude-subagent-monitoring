import {
  apiRoute,
  assertSameOrigin,
  checkRateLimit,
  jsonOk,
} from "@/lib/http";
import { requireAdmin } from "@/features/access/server/guards";
import { getAdminOverview } from "@/features/admin/server/admin-service";

export const GET = apiRoute("GET /api/admin/overview", async (request) => {
  const user = await requireAdmin();
  checkRateLimit(request, "admin-overview", user.id, 60, 60_000);
  const data = await getAdminOverview();
  return jsonOk(data);
});

export const POST = apiRoute("POST /api/admin/overview", async (request) => {
  assertSameOrigin(request);
  const user = await requireAdmin();
  checkRateLimit(request, "admin-overview-post", user.id, 30, 60_000);
  const data = await getAdminOverview();
  return jsonOk(data);
});
