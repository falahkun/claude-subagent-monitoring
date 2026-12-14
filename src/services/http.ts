export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;
  traceId?: string;

  constructor(
    message: string,
    options: {
      status: number;
      code: string;
      details?: unknown;
      traceId?: string;
    },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.traceId = options.traceId;
  }
}

type ErrorPayload = {
  error?: { code?: string; message?: string; details?: unknown };
  traceId?: string;
};

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const errorPayload = (payload ?? {}) as ErrorPayload;
    throw new ApiClientError(
      errorPayload.error?.message ?? `Request failed (${response.status})`,
      {
        status: response.status,
        code: errorPayload.error?.code ?? "REQUEST_FAILED",
        details: errorPayload.error?.details,
        traceId: errorPayload.traceId,
      },
    );
  }

  return payload as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function apiPost<T, B = unknown>(path: string, body?: B): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<T, B = unknown>(path: string, body: B): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function apiDelete<T>(path: string): Promise<T> {
  return request<T>(path, { method: "DELETE" });
}
