import type { BoardConnection } from "@/features/projects/types";

export type BootstrapVariant =
  | "claude"
  | "codex"
  | "opencode"
  | "universal";

export type BootstrapPrompt = {
  id: BootstrapVariant;
  label: string;
  hint: string;
  prompt: string;
};

function credentials(connection: BoardConnection) {
  return {
    url: connection.apiUrl,
    projectId: connection.projectId,
    apiKey: connection.secretKey,
    mcp: connection.mcpUrl,
    skill: connection.skillUrl,
  };
}

export function buildProjectManifestYaml(
  connection: BoardConnection,
  options: {
    agentName?: string;
    provider?: string;
    role?: string;
    skin?: string;
  } = {},
): string {
  const c = credentials(connection);
  return [
    `url: "${c.url}"`,
    `project_id: "${c.projectId}"`,
    `api_key: "${c.apiKey}"`,
    `agent_name: "${options.agentName ?? "Agent"}"`,
    `provider: "${options.provider ?? "custom"}"`,
    `role: "${options.role ?? "engineer"}"`,
    `skin: "${options.skin ?? "mocha"}"`,
  ].join("\n");
}

export function buildBootstrapPrompts(
  connection: BoardConnection,
  projectName: string,
): BootstrapPrompt[] {
  const c = credentials(connection);

  const downloadGlobal = `mkdir -p ~/.agent-station ~/.claude/skills/agent-station ~/.agents/skills/agent-station
curl -fsSL "${c.mcp}" -o ~/.agent-station/agent-monitor-mcp.mjs
curl -fsSL "${c.skill}" -o ~/.claude/skills/agent-station/SKILL.md
cp ~/.claude/skills/agent-station/SKILL.md ~/.agents/skills/agent-station/SKILL.md`;

  const yamlClaude = buildProjectManifestYaml(connection, {
    agentName: "Claude Code",
    provider: "claude-code",
  });
  const yamlCodex = buildProjectManifestYaml(connection, {
    agentName: "Codex",
    provider: "codex",
  });
  const yamlOpenCode = buildProjectManifestYaml(connection, {
    agentName: "OpenCode",
    provider: "opencode",
  });

  const claude = `Connect this workspace to Agent Station project "${projectName}".

STEP 1 — Global setup (SKIP if ~/.agent-station/agent-monitor-mcp.mjs and the "agent-station" MCP server are already installed):
${downloadGlobal}
claude mcp add --scope user agent-station -- bash -lc 'exec node ~/.agent-station/agent-monitor-mcp.mjs'

Optional one-time Claude Code hooks in ~/.claude/settings.json (so the cat automatically switches to working/idle on every tool call; skip if already added):
{
  "hooks": {
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook UserPromptSubmit" }] }],
    "PreToolUse": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook PreToolUse" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node ~/.agent-station/agent-monitor-mcp.mjs --hook Stop" }] }]
  }
}

STEP 2 — Project manifest (do this for every new project):
Create ".agent-station.yaml" in the project root with:
${yamlClaude}

Add ".agent-station.yaml" to .gitignore immediately so the API key is never committed.

STEP 3 — Start tracking (and follow ~/.claude/skills/agent-station/SKILL.md on EVERY prompt):
1. Call station_connect with cwd set to this project root.
2. Call station_list_tasks, then station_create_task (with steps and start: true) before editing code.
3. Call station_update_step as you finish each step, and station_update_task / station_heartbeat("idle") when done.`;

  const codex = `Connect this workspace to Agent Station project "${projectName}".

STEP 1 — Global setup (SKIP if ~/.agent-station/agent-monitor-mcp.mjs and [mcp_servers.agent_station] are already installed):
${downloadGlobal}
Add once to ~/.codex/config.toml:
[mcp_servers.agent_station]
command = "bash"
args = ["-lc", "exec node ~/.agent-station/agent-monitor-mcp.mjs"]

STEP 2 — Project manifest (do this for every new project):
Create ".agent-station.yaml" in the project root with:
${yamlCodex}

Add ".agent-station.yaml" to .gitignore immediately so the API key is never committed.

STEP 3 — Start tracking (follow ~/.agents/skills/agent-station/SKILL.md on EVERY prompt):
1. Call station_connect with cwd set to this project root.
2. Call station_list_tasks, then station_create_task (with steps and start: true) before editing code.
3. Check off steps with station_update_step, update status when done, and set heartbeat to idle.`;

  const opencode = `Connect this workspace to Agent Station project "${projectName}".

STEP 1 — Global setup (SKIP if ~/.agent-station/agent-monitor-mcp.mjs and "agent-station" in ~/.config/opencode/opencode.json are already installed):
${downloadGlobal}
Add once to ~/.config/opencode/opencode.json:
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "agent-station": {
      "type": "local",
      "command": ["bash", "-lc", "exec node ~/.agent-station/agent-monitor-mcp.mjs"],
      "enabled": true
    }
  }
}

STEP 2 — Project manifest (do this for every new project):
Create ".agent-station.yaml" in the project root with:
${yamlOpenCode}

Add ".agent-station.yaml" to .gitignore immediately so the API key is never committed.

STEP 3 — Start tracking (follow ~/.agents/skills/agent-station/SKILL.md on EVERY prompt):
1. Call station_connect with cwd set to this project root.
2. Call station_list_tasks, then station_create_task (with steps and start: true) before editing code.
3. Update steps with station_update_step as you work and mark done/idle when finished.`;

  const universal = `Connect this coding session to Agent Station project "${projectName}".
Read the full skill & instruction loop at ${c.skill}.

Project manifest (.agent-station.yaml — add to .gitignore):
${buildProjectManifestYaml(connection, { agentName: "My Agent", provider: "custom" })}

Direct JSON API (if your agent does not support MCP):
Base URL: ${c.url}
Project ID: ${c.projectId}
API key: ${c.apiKey}

Headers on every request:
  Authorization: Bearer ${c.apiKey}
  X-Project-Id: ${c.projectId}

Per-prompt loop:
1. POST /api/agent/connect -> save agent.id as X-Agent-Id
2. GET  /api/agent/tasks   -> inspect open tasks
3. POST /api/agent/tasks   -> create task with steps and start: true before editing
4. PATCH /api/agent/tasks/{taskId}/steps/{stepId} -> { "status": "done" }
5. POST /api/agent/heartbeat -> { "status": "working" | "idle", "currentTaskId": "<taskId|null>" }
6. POST /api/agent/disconnect -> { "reason": "session ended" }

Never commit or print the API key.`;

  return [
    {
      id: "claude",
      label: "Claude Code",
      hint: "global MCP + hooks + .agent-station.yaml",
      prompt: claude,
    },
    {
      id: "codex",
      label: "Codex",
      hint: "global config.toml + .agent-station.yaml",
      prompt: codex,
    },
    {
      id: "opencode",
      label: "OpenCode",
      hint: "global opencode.json + .agent-station.yaml",
      prompt: opencode,
    },
    {
      id: "universal",
      label: "Any agent",
      hint: "SKILL.md + raw HTTP flow",
      prompt: universal,
    },
  ];
}
