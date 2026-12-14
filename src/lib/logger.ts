import "server-only";
import { activeTraceId } from "@/lib/telemetry";

type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

const SENSITIVE =
  /api[-_]?key|secret|token|password|authorization|cookie|session/i;

function scrub(fields: Fields): Fields {
  const out: Fields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (SENSITIVE.test(key)) {
      out[key] = "[redacted]";
    } else if (value instanceof Error) {
      out[key] = { name: value.name, message: value.message };
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function log(level: Level, event: string, fields: Fields = {}): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: process.env.OTEL_SERVICE_NAME ?? "agent-station",
    env: process.env.NODE_ENV ?? "development",
    event,
    trace_id: activeTraceId(),
    ...scrub(fields),
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
