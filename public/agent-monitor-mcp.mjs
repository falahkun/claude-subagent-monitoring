/**
 * Agent Station MCP bridge & hook runner (stdio, zero dependencies).
 *
 * Config resolution order (per call):
 *   1. Local project manifest walking up from cwd/process.cwd():
 *      .agent-station.yaml | agent-station.yaml | .agent-station.yml | agent-station.yml | .agent-station.json
 *      (or custom path via AGENT_STATION_MANIFEST)
 *   2. Environment variables:
 *      AGENT_STATION_URL         default http://localhost:3000
 *      AGENT_STATION_PROJECT_ID  required if no manifest
 *      AGENT_STATION_API_KEY     required if no manifest
 *      AGENT_STATION_AGENT_NAME  default "Agent"
 *      AGENT_STATION_PROVIDER    default "custom"
 *      AGENT_STATION_ROLE        default "engineer"
 *      AGENT_STATION_SKIN        optional (mocha|mint|sky|rose|grape|charcoal|butter|peach)
 *
 * Hook mode (for Claude Code / hook-capable agents):
 *   node agent-monitor-mcp.mjs --hook [UserPromptSubmit|PreToolUse|PostToolUse|Stop]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const SERVER_NAME = "agent-station";
const SERVER_VERSION = "1.1.0";
const PROTOCOL_VERSION = "2024-11-05";
const REQUEST_TIMEOUT_MS = 20_000;
const HEARTBEAT_INTERVAL_MS = 25_000;
const HOOK_TIMEOUT_MS = 2_500;
const HOOK_THROTTLE_MS = 12_000;

const MANIFEST_NAMES = [
  ".agent-station.yaml",
  "agent-station.yaml",
  ".agent-station.yml",
  "agent-station.yml",
  ".agent-station.json",
];

const envDefaults = {
  url: (process.env.AGENT_STATION_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  ),
  projectId: process.env.AGENT_STATION_PROJECT_ID ?? "",
  apiKey: process.env.AGENT_STATION_API_KEY ?? "",
  name: process.env.AGENT_STATION_AGENT_NAME ?? "Agent",
  provider: process.env.AGENT_STATION_PROVIDER ?? "custom",
  role: process.env.AGENT_STATION_ROLE ?? "engineer",
  skin: process.env.AGENT_STATION_SKIN ?? "",
};

const state = {
  agentId: null,
  projectId: null,
  connectedAt: null,
  status: "idle",
  currentTaskId: null,
  cwd: process.cwd(),
  heartbeatTimer: null,
};

function log(message) {
  process.stderr.write(`[agent-station] ${message}\n`);
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseManifestContent(raw, filePath) {
  if (filePath.endsWith(".json")) {
    return JSON.parse(raw);
  }
  const result = {};
  for (const line of raw.split(/\r?\n/)) {
    const cleaned = line.replace(/\s+#.*$/, "").trim();
    if (!cleaned || cleaned.startsWith("#") || cleaned === "---") continue;
    const colon = cleaned.indexOf(":");
    if (colon === -1) continue;
    const key = cleaned.slice(0, colon).trim();
    const val = stripQuotes(cleaned.slice(colon + 1));
    if (key && val !== "") {
      result[key] = val;
    }
  }
  return result;
}

function findManifest(startDir) {
  const custom = process.env.AGENT_STATION_MANIFEST?.trim();
  let dir = path.resolve(startDir || process.cwd());
  while (true) {
    const candidates = custom ? [custom, ...MANIFEST_NAMES] : MANIFEST_NAMES;
    for (const name of candidates) {
      const candidate = path.isAbsolute(name) ? name : path.join(dir, name);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const raw = fs.readFileSync(candidate, "utf8");
          return { path: candidate, data: parseManifestContent(raw, candidate) };
        }
      } catch {
        // ignore unreadable candidate
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function resolveConfig(cwdOverride) {
  const manifest = findManifest(cwdOverride || state.cwd || process.cwd());
  const m = manifest?.data ?? {};
  const url = String(m.url ?? m.api_url ?? m.apiUrl ?? envDefaults.url).replace(
    /\/+$/,
    "",
  );
  const projectId = String(
    m.project_id ?? m.projectId ?? envDefaults.projectId ?? "",
  ).trim();
  const apiKey = String(
    m.api_key ?? m.apiKey ?? envDefaults.apiKey ?? "",
  ).trim();
  const name = String(
    m.agent_name ?? m.agentName ?? m.name ?? envDefaults.name ?? "Agent",
  ).trim();
  const provider = String(m.provider ?? envDefaults.provider ?? "custom").trim();
  const role = String(m.role ?? envDefaults.role ?? "engineer").trim();
  const skin = String(m.skin ?? envDefaults.skin ?? "").trim();

  return {
    url,
    projectId,
    apiKey,
    name,
    provider,
    role,
    skin,
    manifestPath: manifest?.path ?? null,
  };
}

function writeMessage(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function respond(id, result) {
  writeMessage({ jsonrpc: "2.0", id, result });
}

function respondError(id, code, message, data) {
  writeMessage({
    jsonrpc: "2.0",
    id,
    error: { code, message, ...(data === undefined ? {} : { data }) },
  });
}

function toolResult(payload, isError = false) {
  return {
    content: [
      {
        type: "text",
        text:
          typeof payload === "string"
            ? payload
            : JSON.stringify(payload, null, 2),
      },
    ],
    isError,
  };
}

async function request(method, reqPath, body, options = {}) {
  const cfg = options.cfg ?? resolveConfig(options.cwd);
  if (!cfg.projectId) {
    throw new Error(
      "No project_id found. Create .agent-station.yaml in your project root or set AGENT_STATION_PROJECT_ID.",
    );
  }
  if (!cfg.apiKey) {
    throw new Error(
      "No api_key found. Create .agent-station.yaml in your project root or set AGENT_STATION_API_KEY.",
    );
  }

  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const agentId = options.agentId ?? state.agentId;

  try {
    const response = await fetch(`${cfg.url}${reqPath}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
        "X-Project-Id": cfg.projectId,
        ...(agentId ? { "X-Agent-Id": agentId } : {}),
        ...(options.extraHeaders ?? {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { raw: text };
    }

    if (!response.ok) {
      const message =
        payload?.error?.message ??
        `Agent Station request failed with ${response.status}`;
      const error = new Error(message);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        `Agent Station did not respond within ${timeoutMs / 1000}s.`,
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function startHeartbeatLoop() {
  if (state.heartbeatTimer) return;
  state.heartbeatTimer = setInterval(() => {
    if (!state.agentId) return;
    request("POST", "/api/agent/heartbeat", {
      status: state.status,
      currentTaskId: state.currentTaskId,
    }).catch(() => {});
  }, HEARTBEAT_INTERVAL_MS);
  if (typeof state.heartbeatTimer.unref === "function") {
    state.heartbeatTimer.unref();
  }
}

function stopHeartbeatLoop() {
  if (!state.heartbeatTimer) return;
  clearInterval(state.heartbeatTimer);
  state.heartbeatTimer = null;
}

async function connect(overrides = {}) {
  if (overrides.cwd) {
    state.cwd = overrides.cwd;
  }
  const cfg = resolveConfig(overrides.cwd);
  const payload = await request(
    "POST",
    "/api/agent/connect",
    {
      projectId: cfg.projectId,
      name: overrides.name ?? cfg.name,
      provider: overrides.provider ?? cfg.provider,
      role: overrides.role ?? cfg.role,
      ...(overrides.skin ?? cfg.skin
        ? { skin: overrides.skin ?? cfg.skin }
        : {}),
    },
    { cfg, agentId: null },
  );

  const agent = payload?.agent;
  if (!agent?.id) throw new Error("Connect response did not include an agent.");
  state.agentId = agent.id;
  state.projectId = cfg.projectId;
  state.connectedAt = new Date().toISOString();
  state.status = "idle";
  startHeartbeatLoop();
  log(
    `connected as ${agent.name} (${agent.id}) at desk ${agent.deskIndex + 1}${
      cfg.manifestPath ? ` via ${path.basename(cfg.manifestPath)}` : ""
    }`,
  );
  return payload;
}

async function ensureConnected(cwd) {
  if (cwd) state.cwd = cwd;
  const cfg = resolveConfig(cwd);
  if (!state.agentId || (cfg.projectId && state.projectId !== cfg.projectId)) {
    await connect({ cwd });
  }
  return state.agentId;
}

const tools = [
  {
    name: "station_connect",
    description:
      "Register this coding session as an agent at its own desk. Reads .agent-station.yaml from cwd if present. Call at the start of a session.",
    inputSchema: {
      type: "object",
      properties: {
        cwd: {
          type: "string",
          description:
            "Working directory containing .agent-station.yaml (recommended when MCP is installed globally).",
        },
        name: { type: "string", description: "Display name for this agent." },
        provider: {
          type: "string",
          description: "Agent provider, e.g. claude-code, codex, opencode.",
        },
        role: { type: "string", description: "Short role label." },
        skin: {
          type: "string",
          description: "Pixel cat skin id.",
          enum: [
            "mocha",
            "mint",
            "sky",
            "rose",
            "grape",
            "charcoal",
            "butter",
            "peach",
          ],
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "station_create_task",
    description:
      "Create a task on the station kanban. Use start=true to also mark it in progress and claim it for this agent.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 2, maxLength: 200 },
        description: { type: "string", maxLength: 8000 },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "urgent"],
        },
        steps: {
          type: "array",
          items: { type: "string", maxLength: 200 },
          maxItems: 30,
        },
        start: { type: "boolean" },
        cwd: { type: "string" },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "station_update_task",
    description:
      "Update a task's status, progress (0-100), title, description or leave a note in the activity feed.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        status: {
          type: "string",
          enum: ["backlog", "in_progress", "blocked", "review", "done"],
        },
        progress: { type: "integer", minimum: 0, maximum: 100 },
        title: { type: "string", minLength: 2, maxLength: 200 },
        description: { type: "string", maxLength: 8000 },
        note: { type: "string", maxLength: 500 },
      },
      required: ["taskId"],
      additionalProperties: false,
    },
  },
  {
    name: "station_update_step",
    description: "Mark a task step as pending, in_progress, done or skipped.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        stepId: { type: "string" },
        status: {
          type: "string",
          enum: ["pending", "in_progress", "done", "skipped"],
        },
      },
      required: ["taskId", "stepId", "status"],
      additionalProperties: false,
    },
  },
  {
    name: "station_list_tasks",
    description: "List the tasks currently on this station, newest first.",
    inputSchema: {
      type: "object",
      properties: {
        cwd: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "station_heartbeat",
    description:
      "Send liveness and working status. Background heartbeats also run automatically while connected.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["connecting", "idle", "working", "offline"],
        },
        currentTaskId: { type: "string", nullable: true },
      },
      additionalProperties: false,
    },
  },
  {
    name: "station_log",
    description:
      "Append a short note to the station activity feed (what you are doing, what failed, what you shipped).",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", minLength: 1, maxLength: 500 },
        type: {
          type: "string",
          enum: [
            "agent.note",
            "agent.progress",
            "agent.blocked",
            "agent.done",
          ],
        },
        taskId: { type: "string" },
        metadata: { type: "object" },
      },
      required: ["message"],
      additionalProperties: false,
    },
  },
  {
    name: "station_disconnect",
    description:
      "Mark this session offline and leave the desk. Call at the end of a session.",
    inputSchema: {
      type: "object",
      properties: { reason: { type: "string", maxLength: 280 } },
      additionalProperties: false,
    },
  },
  {
    name: "station_fire_agent",
    description:
      "Permanently remove (fire) an agent from the project and free its desk. Omit agentId/name to fire the current session agent.",
    inputSchema: {
      type: "object",
      properties: {
        agentId: {
          type: "string",
          description: "Target agent UUID to fire. Defaults to current agent.",
        },
        name: {
          type: "string",
          description: "Target agent name to fire if agentId is not given.",
        },
        reason: { type: "string", maxLength: 200 },
        cwd: { type: "string" },
      },
      additionalProperties: false,
    },
  },
];

async function callTool(name, args = {}) {
  switch (name) {
    case "station_connect":
      return connect(args);

    case "station_create_task": {
      await ensureConnected(args.cwd);
      const payload = await request("POST", "/api/agent/tasks", {
        title: args.title,
        description: args.description ?? "",
        priority: args.priority ?? "medium",
        steps: args.steps ?? [],
        start: Boolean(args.start),
      });
      if (args.start && payload?.task?.id) {
        state.status = "working";
        state.currentTaskId = payload.task.id;
      }
      return payload;
    }

    case "station_update_task": {
      await ensureConnected();
      const { taskId, ...patch } = args;
      if (!taskId) throw new Error("taskId is required.");
      const payload = await request("PATCH", `/api/agent/tasks/${taskId}`, patch);
      if (patch.status === "in_progress") {
        state.status = "working";
        state.currentTaskId = taskId;
      } else if (patch.status === "done" || patch.status === "review") {
        state.status = "idle";
        if (state.currentTaskId === taskId) state.currentTaskId = null;
      }
      return payload;
    }

    case "station_update_step": {
      await ensureConnected();
      if (!args.taskId || !args.stepId) {
        throw new Error("taskId and stepId are required.");
      }
      return request(
        "PATCH",
        `/api/agent/tasks/${args.taskId}/steps/${args.stepId}`,
        { status: args.status },
      );
    }

    case "station_list_tasks": {
      await ensureConnected(args.cwd);
      return request("GET", "/api/agent/tasks");
    }

    case "station_heartbeat": {
      await ensureConnected();
      if (args.status) state.status = args.status;
      if (args.currentTaskId !== undefined) {
        state.currentTaskId = args.currentTaskId;
      }
      return request("POST", "/api/agent/heartbeat", {
        status: args.status,
        currentTaskId: args.currentTaskId,
      });
    }

    case "station_log": {
      await ensureConnected();
      return request("POST", "/api/agent/log", {
        message: args.message,
        type: args.type ?? "agent.note",
        taskId: args.taskId,
        metadata: args.metadata,
      });
    }

    case "station_disconnect": {
      if (!state.agentId) {
        return { disconnected: false, reason: "agent was never connected" };
      }
      const payload = await request("POST", "/api/agent/disconnect", {
        reason: args.reason,
      });
      state.agentId = null;
      state.projectId = null;
      state.connectedAt = null;
      state.currentTaskId = null;
      state.status = "idle";
      stopHeartbeatLoop();
      return payload;
    }

    case "station_fire_agent": {
      if (args.cwd) state.cwd = args.cwd;
      if (!args.agentId && !args.name && !state.agentId) {
        return {
          fired: false,
          reason: "provide agentId/name or connect first",
        };
      }
      const payload = await request("POST", "/api/agent/fire", {
        ...(args.agentId ? { agentId: args.agentId } : {}),
        ...(args.name ? { name: args.name } : {}),
        ...(args.reason ? { reason: args.reason } : {}),
      });
      if (payload?.agentId && payload.agentId === state.agentId) {
        state.agentId = null;
        state.projectId = null;
        state.connectedAt = null;
        state.currentTaskId = null;
        stopHeartbeatLoop();
      }
      return payload;
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function runHook() {
  let raw = "";
  try {
    raw = fs.readFileSync(0, "utf8");
  } catch {
    raw = "";
  }
  let hookInput = {};
  try {
    hookInput = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    hookInput = {};
  }

  const eventArg = process.argv[process.argv.indexOf("--hook") + 1] ?? "";
  const eventName = hookInput.hook_event_name ?? eventArg;
  const cwd = hookInput.cwd ?? process.cwd();
  const cfg = resolveConfig(cwd);

  if (!cfg.projectId || !cfg.apiKey) {
    process.exit(0);
  }

  const stateDir = path.join(os.homedir(), ".agent-station");
  const stateFile = path.join(stateDir, `hook-${cfg.projectId}.json`);
  let hookState = {};
  try {
    hookState = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  } catch {
    hookState = {};
  }

  const now = Date.now();
  const isToolEvent =
    eventName === "PreToolUse" || eventName === "PostToolUse";

  if (
    isToolEvent &&
    hookState.agentId &&
    hookState.lastBeatAt &&
    now - hookState.lastBeatAt < HOOK_THROTTLE_MS
  ) {
    process.exit(0);
  }

  try {
    let agentId = hookState.agentId;
    if (!agentId) {
      const connected = await request(
        "POST",
        "/api/agent/connect",
        {
          projectId: cfg.projectId,
          name: cfg.name,
          provider: cfg.provider,
          role: cfg.role,
          ...(cfg.skin ? { skin: cfg.skin } : {}),
        },
        { cfg, agentId: null, timeoutMs: HOOK_TIMEOUT_MS },
      );
      agentId = connected?.agent?.id ?? null;
    }

    if (agentId) {
      const nextStatus = eventName === "Stop" ? "idle" : "working";
      await request(
        "POST",
        "/api/agent/heartbeat",
        { status: nextStatus },
        { cfg, agentId, timeoutMs: HOOK_TIMEOUT_MS },
      );

      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(
        stateFile,
        JSON.stringify({ agentId, lastBeatAt: now, status: nextStatus }),
      );
    }
  } catch {
    // Never block the coding agent when station is offline
  }
  process.exit(0);
}

if (process.argv.includes("--hook")) {
  runHook().catch(() => process.exit(0));
} else {
  async function handleMessage(message) {
    const { id, method, params } = message;
    const isNotification = id === undefined || id === null;

    if (method === "initialize") {
      respond(id, {
        protocolVersion:
          params?.protocolVersion && typeof params.protocolVersion === "string"
            ? params.protocolVersion
            : PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });
      return;
    }

    if (method === "notifications/initialized" || isNotification) {
      return;
    }

    if (method === "ping") {
      respond(id, {});
      return;
    }

    if (method === "tools/list") {
      respond(id, { tools });
      return;
    }

    if (method === "tools/call") {
      const name = params?.name;
      const args = params?.arguments ?? {};
      try {
        const result = await callTool(name, args);
        respond(id, toolResult(result));
      } catch (error) {
        respond(
          id,
          toolResult(
            {
              error: error.message,
              status: error.status ?? null,
              details: error.payload?.error ?? null,
            },
            true,
          ),
        );
      }
      return;
    }

    if (method === "resources/list") {
      respond(id, { resources: [] });
      return;
    }

    if (method === "prompts/list") {
      respond(id, { prompts: [] });
      return;
    }

    if (!isNotification) {
      respondError(id, -32601, `Method not found: ${method}`);
    }
  }

  let buffer = "";
  let queue = Promise.resolve();

  process.stdout.on("error", (error) => {
    if (error.code === "EPIPE") process.exit(0);
    log(`stdout failed: ${error.message}`);
  });

  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let newline = buffer.indexOf("\n");
    while (newline !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
      if (!line) continue;

      let message;
      try {
        message = JSON.parse(line);
      } catch {
        log("ignored a non-JSON line on stdin");
        continue;
      }

      queue = queue
        .then(() => handleMessage(message))
        .catch((error) => {
          log(`handler failed: ${error.message}`);
          if (message?.id !== undefined && message?.id !== null) {
            respondError(message.id, -32603, "Internal error", error.message);
          }
        });
    }
  });

  process.stdin.on("end", () => {
    stopHeartbeatLoop();
    queue.finally(() => {
      if (state.agentId) {
        request("POST", "/api/agent/disconnect", {
          reason: "mcp bridge closed",
        }).catch(() => {});
      }
      setTimeout(() => process.exit(0), 150);
    });
  });

  const initialCfg = resolveConfig();
  log(
    `ready · ${initialCfg.url} · ${
      initialCfg.manifestPath
        ? `manifest ${initialCfg.manifestPath}`
        : initialCfg.projectId
          ? `project ${initialCfg.projectId.slice(0, 8)}…`
          : "global mode (reads .agent-station.yaml per project)"
    }`,
  );
}
