import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limit";
import { log } from "@/lib/logger";
import { activeTraceId, withSpan } from "@/lib/telemetry";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function jsonError(
  error: unknown,
  route: string,
): NextResponse<{
  error: { code: string; message: string; details?: unknown };
  traceId?: string;
}> {
  const traceId = activeTraceId();
  if (error instanceof ApiError) {
    if (error.status >= 500) {
      log("error", "api.error", {
        route,
        code: error.code,
        message: error.message,
      });
    }
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
        traceId,
      },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "The request payload is invalid.",
          details: error.flatten(),
        },
        traceId,
      },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }
  log("error", "api.unhandled", { route, error });
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
      traceId,
    },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function parseJson<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 128_000) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  return schema.parse(body);
}

export function getRequestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.slice(0, 64) ?? "local";
}

export function checkRateLimit(
  request: Request,
  scope: string,
  identifier: string,
  limit = 120,
  windowMs = 60_000,
): void {
  const result = rateLimit(
    rateLimitKey(scope, `${identifier}:${getRequestIp(request)}`),
    limit,
    windowMs,
  );
  if (!result.allowed) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      `Too many requests. Retry in ${result.retryAfterSeconds}s.`,
      { retryAfterSeconds: result.retryAfterSeconds },
    );
  }
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  const allowed = new Set<string>();
  for (const value of [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ]) {
    if (!value) continue;
    try {
      allowed.add(new URL(value).origin);
    } catch {
      // ignore invalid env values
    }
  }
  if (origin) {
    if (!allowed.has(origin)) {
      throw new ApiError(403, "CSRF_ORIGIN_MISMATCH", "Invalid request origin.");
    }
    return;
  }
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new ApiError(403, "CSRF_BLOCKED", "Cross-site request blocked.");
  }
}

export function apiRoute<TContext>(
  route: string,
  handler: (request: NextRequest, context: TContext) => Promise<Response>,
): (request: NextRequest, context: TContext) => Promise<Response> {
  return async (request, context) =>
    withSpan(
      `http ${route}`,
      {
        "http.route": route,
        "http.request.method": request.method,
        "url.path": request.nextUrl.pathname,
      },
      async () => {
        try {
          return await handler(request, context);
        } catch (error) {
          return jsonError(error, route);
        }
      },
    );
}
