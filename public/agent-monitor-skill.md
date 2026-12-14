---
name: agent-station
description: Live task & workspace tracking for Agent Station. Use on EVERY substantive user prompt when .agent-station.yaml exists in the workspace (or AGENT_STATION_PROJECT_ID is configured): connect, create/claim a task before editing, check off steps in real time, and finish cleanly.
---

# Agent Station — Session Instructions

Follow this workflow on **every user request** in a workspace connected to Agent Station.

## 0. Project Manifest (`.agent-station.yaml`)

The global `agent-station` MCP bridge automatically reads `.agent-station.yaml` (or `agent-station.yaml` / `.agent-station.json`) from your working directory:

```yaml
url: "http://localhost:3000"
project_id: "<uuid>"
api_key: "as_live_..."
agent_name: "Claude Code"
provider: "claude-code"
role: "engineer"
skin: "mocha"
```

- Always keep `.agent-station.yaml` in `.gitignore`. Never print or commit `api_key`.
- When calling `station_connect`, pass `cwd: "<workspace root>"` if the MCP server was registered globally.

## 1. Per-Prompt Realtime Loop (Mandatory)

Do **not** only connect once and stop updating. On **every** new user prompt:

1. **Connect & inspect**:
   - Call `station_connect({ cwd: "<workspace>" })` once per session (safe to re-call if switching projects).
   - Call `station_list_tasks({ cwd: "<workspace>" })` to see open tasks and avoid duplicates.
2. **Create or claim a task BEFORE editing code**:
   - If the request is a new piece of work, call `station_create_task` with a concise `title`, `description`, `priority`, 3–6 concrete `steps`, and `start: true`.
   - If continuing an existing task, call `station_update_task({ taskId, status: "in_progress" })` and `station_heartbeat({ status: "working", currentTaskId: taskId })`.
3. **Stream progress as you work**:
   - After completing each meaningful step, immediately call `station_update_step({ taskId, stepId, status: "done" })` (this recomputes progress and updates the pixel office & kanban live).
   - Call `station_log({ message, type: "agent.progress", taskId })` on key milestones, test runs, or blockers.
   - If blocked, call `station_update_task({ taskId, status: "blocked", note: "..." })`.
4. **Finish cleanly**:
   - When done, call `station_update_task({ taskId, status: "done", progress: 100 })` (or `"review"` if human verification is needed).
   - Call `station_heartbeat({ status: "idle", currentTaskId: null })` so the cat leaves the desk and idles in the office.
   - At the end of the entire session, call `station_disconnect({ reason: "session finished" })`.

## 2. Optional Claude Code Hooks (Auto-Working Status)

If using Claude Code, you can also attach `--hook` in `~/.claude/settings.json` (or `.claude/settings.json`) so the cat automatically switches to `working` during tool calls and `idle` when the turn stops:

```json
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook UserPromptSubmit" }] }],
    "PreToolUse": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook PreToolUse" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook Stop" }] }]
  }
}
```

Hooks are throttled (12s on tool calls) and silently no-op in directories without `.agent-station.yaml`.

## 3. MCP Tools Reference

| Tool | When |
| --- | --- |
| `station_connect` | Once at session start (pass `cwd` so global MCP finds `.agent-station.yaml`). |
| `station_list_tasks` | Before creating a task, to check what already exists. |
| `station_create_task` | Before editing code on a new request. Set `start: true` and 3–6 `steps`. |
| `station_update_task` | Change `status` (`backlog`, `in_progress`, `blocked`, `review`, `done`), `progress` 0–100, or add `note`. |
| `station_update_step` | Mark a step `pending`, `in_progress`, `done`, or `skipped`. |
| `station_heartbeat` | Set `status` (`working` / `idle`) and `currentTaskId`. Background heartbeats also run every 25s. |
| `station_log` | Short human-readable notes for the activity feed. |
| `station_disconnect` | At session end. |
| `station_fire_agent` | Permanently remove an agent and free its desk (`agentId`, `name`, or current session). |

## 4. Direct HTTP API (for agents without MCP)

All requests require:

```
Authorization: Bearer <API_KEY>
X-Project-Id: <PROJECT_ID>
Content-Type: application/json
```

After `POST /api/agent/connect`, also send `X-Agent-Id: <agent.id>`.

- `POST /api/agent/connect` — `{ projectId, name, provider, role, skin }` (max 10 agents per project; same name reuses desk)
- `GET /api/agent/tasks` — list tasks
- `POST /api/agent/tasks` — `{ title, description, priority, start, steps }`
- `PATCH /api/agent/tasks/{taskId}` — `{ status, progress, note }`
- `PATCH /api/agent/tasks/{taskId}/steps/{stepId}` — `{ status }`
- `POST /api/agent/heartbeat` — `{ status, currentTaskId }`
- `POST /api/agent/log` — `{ message, type, taskId }`
- `POST /api/agent/disconnect` — `{ reason }`
- `POST /api/agent/fire` or `DELETE /api/agent/agents/{agentId}` — `{ agentId, reason }`
