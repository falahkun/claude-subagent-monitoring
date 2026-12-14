import "dotenv/config";
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { and, lt, ne } from "drizzle-orm";
import { verifyRealtimeToken } from "./src/lib/security/realtime-token";
import { db } from "./src/lib/db";
import { agents } from "./src/lib/db/schema";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOST ?? "0.0.0.0";
const port = Number.parseInt(process.env.PORT ?? "3000", 10);

const allowedOrigins = new Set(
  [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_APP_URL]
    .filter(Boolean)
    .map((value) => {
      try {
        return new URL(value as string).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean),
);
if (dev) {
  allowedOrigins.add(`http://localhost:${port}`);
  allowedOrigins.add(`http://127.0.0.1:${port}`);
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

const httpServer = createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error(
      JSON.stringify({
        level: "error",
        event: "next.request.failed",
        message: error instanceof Error ? error.message : "unknown",
      }),
    );
    if (!res.headersSent) res.statusCode = 500;
    res.end();
  });
});

const io = new Server(httpServer, {
  path: "/api/socket",
  serveClient: false,
  maxHttpBufferSize: 64 * 1024,
  pingInterval: 25_000,
  pingTimeout: 20_000,
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("origin_not_allowed"));
    },
    credentials: true,
  },
});

io.use((socket, next) => {
  const origin = socket.handshake.headers.origin;
  if (origin && !allowedOrigins.has(origin)) {
    next(new Error("origin_not_allowed"));
    return;
  }
  const token =
    typeof socket.handshake.auth?.token === "string"
      ? socket.handshake.auth.token
      : "";
  const payload = verifyRealtimeToken(token);
  if (!payload) {
    next(new Error("unauthorized"));
    return;
  }
  socket.data.auth = payload;
  next();
});

io.on("connection", (socket) => {
  const auth = socket.data.auth as {
    projectId: string;
    userId: string;
    role: string;
  };
  void socket.join(`project:${auth.projectId}`);
  socket.emit("realtime.ready", {
    projectId: auth.projectId,
    at: new Date().toISOString(),
  });
});

(globalThis as typeof globalThis & { __agentStationIo?: Server }).__agentStationIo =
  io;

const offlineSweep = setInterval(async () => {
  try {
    const cutoff = new Date(Date.now() - 2 * 60 * 1000);
    const stale = await db
      .select({
        id: agents.id,
        projectId: agents.projectId,
        status: agents.status,
      })
      .from(agents)
      .where(and(lt(agents.lastSeenAt, cutoff), ne(agents.status, "offline")));
    if (stale.length === 0) return;
    await db
      .update(agents)
      .set({ status: "offline", updatedAt: new Date() })
      .where(and(lt(agents.lastSeenAt, cutoff), ne(agents.status, "offline")));
    for (const agent of stale) {
      io.to(`project:${agent.projectId}`).emit("agent.updated", {
        agentId: agent.id,
        status: "offline",
        at: new Date().toISOString(),
      });
      io.to(`project:${agent.projectId}`).emit("board.changed", {
        reason: "agent.updated",
        at: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "warn",
        event: "agent.offline_sweep_failed",
        message: error instanceof Error ? error.message : "unknown",
      }),
    );
  }
}, 60_000);
offlineSweep.unref();

httpServer.listen(port, hostname, () => {
  console.log(
    JSON.stringify({
      level: "info",
      event: "server.started",
      url: `http://${hostname === "0.0.0.0" ? "localhost" : hostname}:${port}`,
      realtime: "/api/socket",
      mode: dev ? "development" : "production",
    }),
  );
});

async function shutdown(signal: string) {
  console.log(JSON.stringify({ level: "info", event: "server.shutdown", signal }));
  clearInterval(offlineSweep);
  io.close();
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
