"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { toast } from "@/components/ui/toast-store";
import { apiPost } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import {
  buildBootstrapPrompts,
  buildProjectManifestYaml,
  type BootstrapVariant,
} from "@/features/projects/utils/bootstrap";
import type { BoardData } from "@/features/projects/types";

export function ProjectSetup({ board }: { board: BoardData }) {
  const queryClient = useQueryClient();
  const connection = board.connection;
  const [variant, setVariant] = useState<BootstrapVariant>("claude");
  const [revealed, setRevealed] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);

  const prompts = useMemo(
    () =>
      connection
        ? buildBootstrapPrompts(connection, board.project.name)
        : [],
    [board.project.name, connection],
  );
  const active = prompts.find((prompt) => prompt.id === variant) ?? prompts[0];
  const manifestYaml = useMemo(
    () =>
      connection
        ? buildProjectManifestYaml(connection, {
            agentName:
              variant === "claude"
                ? "Claude Code"
                : variant === "codex"
                  ? "Codex"
                  : variant === "opencode"
                    ? "OpenCode"
                    : "Agent",
            provider:
              variant === "claude"
                ? "claude-code"
                : variant === "universal"
                  ? "custom"
                  : variant,
          })
        : "",
    [connection, variant],
  );

  async function rotateKey() {
    setRotating(true);
    try {
      const result = await apiPost<{ secretKey: string; preview: string }>(
        endpoints.rotateKey(board.project.id),
      );
      queryClient.setQueryData<BoardData>(
        ["board", board.project.id],
        (current) =>
          current && current.connection
            ? {
                ...current,
                connection: {
                  ...current.connection,
                  secretKey: result.secretKey,
                },
              }
            : current,
      );
      setRevealed(true);
      setConfirmRotate(false);
      toast("API key rotated — update your agent config", "success");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "Could not rotate the key",
        "error",
      );
    } finally {
      setRotating(false);
    }
  }

  if (!connection) {
    return (
      <div className="border border-amber/30 bg-amber/5 p-6">
        <p className="flex items-center gap-2 font-mono text-[11px] text-amber">
          <LockKeyhole className="size-4" /> Connection details are private to
          the project owner.
        </p>
        <p className="mt-2 font-mono text-[10px] leading-5 text-muted">
          You are viewing this station as an administrator. Ask the owner for a
          bootstrap prompt if you need to connect an agent.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      <div className="space-y-3">
        <section className="border border-line bg-surface/70">
          <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
            <h2 className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-fog">
              <PlugZap className="size-3 text-lime" /> Connection
            </h2>
            <Badge tone={board.stats.onlineAgents > 0 ? "lime" : "neutral"}>
              {board.stats.onlineAgents > 0 ? "agent online" : "waiting"}
            </Badge>
          </div>

          <div className="space-y-2.5 p-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-dim">
                  API base
                </span>
                <CopyButton value={connection.apiUrl} compact />
              </div>
              <code className="block truncate border border-line bg-ink-950 px-2 py-1.5 font-mono text-[9px] text-cyan">
                {connection.apiUrl}
              </code>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-dim">
                  Project ID
                </span>
                <CopyButton value={connection.projectId} compact />
              </div>
              <code className="block truncate border border-line bg-ink-950 px-2 py-1.5 font-mono text-[9px] text-muted">
                {connection.projectId}
              </code>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.14em] text-dim">
                  <KeyRound className="size-2.5" /> API key
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRevealed((value) => !value)}
                    className="border border-line bg-surface-2 p-1 text-dim transition hover:text-fog"
                    aria-label={revealed ? "Hide API key" : "Reveal API key"}
                  >
                    {revealed ? (
                      <EyeOff className="size-3" />
                    ) : (
                      <Eye className="size-3" />
                    )}
                  </button>
                  <CopyButton value={connection.secretKey} compact />
                </div>
              </div>
              <code className="block break-all border border-line bg-ink-950 px-2 py-1.5 font-mono text-[9px] text-lime">
                {revealed
                  ? connection.secretKey
                  : `${connection.secretKey.slice(0, 12)}${"•".repeat(18)}`}
              </code>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-dim">
                  .agent-station.yaml
                </span>
                <CopyButton value={manifestYaml} label="Copy YAML" compact />
              </div>
              <pre className="max-h-28 overflow-auto border border-line bg-ink-950 px-2 py-1.5 font-mono text-[8px] leading-4 text-muted">
                {revealed
                  ? manifestYaml
                  : manifestYaml.replace(
                      connection.secretKey,
                      `${connection.secretKey.slice(0, 12)}${"•".repeat(12)}`,
                    )}
              </pre>
            </div>

            <div className="border border-amber/25 bg-amber/[0.06] p-2.5">
              <p className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-amber">
                <AlertTriangle className="size-3" /> keep it secret
              </p>
              <p className="mt-1 font-mono text-[8px] leading-4 text-muted">
                The key is stored hashed and encrypted. It is shown only to you.
                If it leaks, rotate it and update your agent.
              </p>
              {confirmRotate ? (
                <div className="mt-2 flex gap-1.5">
                  <Button
                    size="sm"
                    variant="danger"
                    loading={rotating}
                    onClick={() => void rotateKey()}
                  >
                    Rotate now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirmRotate(false)}
                    disabled={rotating}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRotate(true)}
                  className="mt-2 flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.1em] text-amber hover:underline"
                >
                  <RefreshCw className="size-2.5" /> rotate key
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="border border-line bg-surface/70 p-3">
          <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-fog">
            <Download className="size-3 text-cyan" /> bridge files
          </p>
          <div className="mt-2 space-y-1.5">
            <a
              href={connection.mcpUrl}
              className="flex items-center justify-between border border-line bg-ink-950/50 px-2 py-1.5 font-mono text-[9px] text-muted transition hover:border-lime/40 hover:text-lime"
            >
              agent-monitor-mcp.mjs <Download className="size-3" />
            </a>
            <a
              href={connection.skillUrl}
              className="flex items-center justify-between border border-line bg-ink-950/50 px-2 py-1.5 font-mono text-[9px] text-muted transition hover:border-lime/40 hover:text-lime"
            >
              agent-monitor-skill.md <Download className="size-3" />
            </a>
          </div>
          <div className="mt-3 border-t border-line pt-2.5">
            <p className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
              <ShieldCheck className="size-3 text-lime" /> safeguarded
            </p>
            <ul className="mt-1.5 space-y-1 font-mono text-[8px] leading-4 text-dim">
              <li className="flex items-center gap-1">
                <Check className="size-2.5 text-lime" /> per-project HMAC
                realtime token
              </li>
              <li className="flex items-center gap-1">
                <Check className="size-2.5 text-lime" /> tenant isolation on
                every query
              </li>
              <li className="flex items-center gap-1">
                <Check className="size-2.5 text-lime" /> rate limits + origin
                checks
              </li>
            </ul>
          </div>
        </section>
      </div>

      <section className="flex min-h-[480px] flex-col border border-line bg-surface/70">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2.5">
          <span className="mr-2 flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-fog">
            <Terminal className="size-3 text-lime" /> bootstrap
          </span>
          {prompts.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              onClick={() => setVariant(prompt.id)}
              className={cn(
                "border px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] transition",
                prompt.id === variant
                  ? "border-lime/60 bg-lime/10 text-lime"
                  : "border-line bg-surface-2 text-muted hover:text-fog",
              )}
            >
              {prompt.label}
            </button>
          ))}
          <span className="ml-auto font-mono text-[8px] text-dim">
            {active?.hint}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-line/60 bg-ink-950/40 px-3 py-1.5">
          <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
            paste into your coding agent
          </span>
          {active && <CopyButton value={active.prompt} label="Copy prompt" />}
        </div>

        <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words bg-ink-950/60 p-4 font-mono text-[10px] leading-5 text-muted">
          {active?.prompt}
        </pre>

        <div className="border-t border-line px-3 py-2 font-mono text-[8px] leading-4 text-dim">
          Install the MCP bridge &amp; SKILL.md once globally, then drop{" "}
          <code className="text-muted">.agent-station.yaml</code> into each
          project root (and add it to <code className="text-muted">.gitignore</code>).
        </div>
      </section>
    </div>
  );
}
