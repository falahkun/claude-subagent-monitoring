import { registerOTel } from "@vercel/otel";

export function register() {
  registerOTel({
    serviceName: process.env.OTEL_SERVICE_NAME ?? "agent-station",
    attributes: {
      "deployment.environment": process.env.NODE_ENV ?? "development",
      "service.version": process.env.npm_package_version ?? "0.1.0",
    },
  });
}
