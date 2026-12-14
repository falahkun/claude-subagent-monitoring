# Agent Station

Agent Station is the control room for coding agents. Each project gets a live
pixel office and a kanban board; coding sessions connect over a small HTTP API or
the bundled MCP bridge and report what they are working on.

- **Pixel office** — agents walk in, take a desk, work, idle, snack, nap and
  leave. Multiple agents per project, ten desks.
- **Kanban board** — backlog, in progress (blocked included), review, done.
  Tasks carry steps, progress, priority and an assigned agent.
- **Realtime** — Socket.IO pushes board changes; the UI invalidates its queries
  on every change instead of polling.
- **Agent bridge** — a zero-dependency MCP stdio server plus a generic HTTP
  contract for Claude Code, Codex, OpenCode and anything else.
- **Multi-tenant** — users only see their own projects. Admins get read-only
  cross-tenant visibility, never project secrets.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19 |
| Language | TypeScript |
| API | Route handlers + Zod validation |
| Data | PostgreSQL 17, Drizzle ORM and migrations |
| Auth | Better Auth (email + password, session cookies) |
| Realtime | Socket.IO on the custom Node server, path `/api/socket` |
| Client state | TanStack Query (server state), Zustand (UI state) |
| Styling | Tailwind CSS 4, custom pixel UI |
| Telemetry | OpenTelemetry via `@vercel/otel`, structured JSON logs |

## Quick start

Requirements: Node 20+, pnpm, Docker.

```bash
pnpm install
cp .env.example .env
# generate a secret and paste it into BETTER_AUTH_SECRET
openssl rand -base64 48

docker compose up -d postgres
pnpm db:migrate
pnpm dev
```

`pnpm dev` runs `server.ts`, which serves Next.js **and** Socket.IO. Plain
`next dev` (`pnpm dev:next`) works for pages but has no realtime.

Open <http://localhost:3000>, create an account, create a station, then open the
Setup tab to copy a bootstrap prompt into your coding agent.

### Local ports

- App: `3000`
- Postgres: `5434` (host) → `5432` (container). 5432/5433 are often taken by
  other local containers, so this project maps to 5434.
- OTel collector: `4318` HTTP, `4317` gRPC (optional profile)
- Jaeger UI: `16686` (optional profile)

Start observability with:

```bash
docker compose --profile observability up -d
```

## Scripts

```bash
pnpm dev            # Next + Socket.IO with tsx watch
pnpm build          # production build
pnpm start          # production server (tsx server.ts)
pnpm typecheck      # tsc --noEmit
pnpm db:generate    # generate a migration from schema changes
pnpm db:migrate     # apply migrations
pnpm db:studio      # Drizzle Studio
pnpm admin:promote  # promote an existing user to admin
```

## How a session flows

1. The owner creates a project. A project API key (`as_live_…`) is generated,
   shown once in the UI and stored as a SHA-256 hash plus AES-256-GCM ciphertext.
2. The owner copies a bootstrap prompt from **Setup** into the coding agent.
3. The agent calls `POST /api/agent/connect` and receives an `agent.id` and a
   desk. Every later request sends `X-Project-Id`, `X-Agent-Id` and the bearer
   key.
4. The agent creates a task, reports steps and progress, and sends heartbeats.
   The station records activity and emits `board.changed`.
5. The dashboard invalidates the board query and refetches; the office and
   kanban update live.
6. On disconnect (or after two minutes without a heartbeat) the agent is shown
   offline and goes to sleep at its desk.

Task-first execution is a convention in the bootstrap prompt and skill, not
something the station enforces.

## Agent integration

The app serves two static files:

- `/agent-monitor-mcp.mjs` — MCP stdio server, no dependencies
- `/agent-monitor-skill.md` — agent-facing skill manifest

MCP tools: `station_connect`, `station_create_task`, `station_update_task`,
`station_update_step`, `station_list_tasks`, `station_heartbeat`,
`station_log`, `station_disconnect`.

Raw HTTP endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/agent/connect` | Register a session, claim a desk |
| GET | `/api/agent/tasks` | List tasks |
| POST | `/api/agent/tasks` | Create a task (optional `start`) |
| PATCH | `/api/agent/tasks/:taskId` | Status, progress, note |
| PATCH | `/api/agent/tasks/:taskId/steps/:stepId` | Step status |
| POST | `/api/agent/heartbeat` | Liveness + current task |
| POST | `/api/agent/log` | Activity note |
| POST | `/api/agent/disconnect` | Leave the floor |

## Project structure

Feature-first. `app` only routes; domains live under `features`.

```
src/
  app/                     # routes, layouts, API handlers only
    (app)/                 # authed shell: dashboard, projects, admin
    (auth)/                # sign-in / sign-up
    api/                   # route handlers
  components/              # shared presentational UI
    layout/ ui/
  features/
    access/server/         # session, admin and tenant guards
    admin/                 # overview service, types, UI
    agents/                # connect/heartbeat services, cat skins
    auth/                  # auth forms, client hooks
    dashboard/             # dashboard home + API service
    kanban/                # board components, dialogs
    marketing/             # landing page
    projects/              # board aggregation, workspace, setup UI
    realtime/              # socket client hook + server emitter
    tasks/                 # lifecycle services, mutations, validation
    workspace/             # pixel office stage and agents
  lib/                     # third-party config: db, auth, telemetry, http
  services/                # fetch client + endpoint map
  types/ utils/            # shared types and helpers
```

## Security and observability

- Tenant isolation is enforced in every query; cross-tenant reads return 404.
- Project keys are hashed and encrypted at rest, returned only to the owner.
- Realtime uses a short-lived HMAC-signed, project-scoped token; rooms are
  `project:<id>`.
- Mutating cookie routes check origin and rate-limit per user/IP.
- Security headers and a strict CSP are set in `next.config.ts`.
- API handlers are wrapped in OpenTelemetry spans; logs are JSON with trace IDs
  and sensitive fields redacted.

See [SECURITY.md](SECURITY.md) for the OWASP/ASVS mapping and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for internals.
