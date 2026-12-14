# Architecture

Agent Station is a single Next.js application with a custom Node server. The
same process serves pages, route handlers and a Socket.IO namespace.

```
coding agent ──HTTP/MCP──▶ /api/agent/*  ──▶ Drizzle ──▶ PostgreSQL
      │                        │
      │                        └── emitProjectBoardChanged ──┐
      │                                                      ▼
owner browser ──REST──▶ /api/projects/*                Socket.IO
      │                        │                     room project:<id>
      └──socket token──▶ /api/projects/:id/realtime-token     │
                                                               ▼
                                            board.changed → invalidate queries
                                            → refetch board → office + kanban
```

## Runtime

`server.ts` starts Next.js through `next({ dev })` and attaches Socket.IO at
`/api/socket`. `pnpm dev` runs it with `tsx watch`, so editing server-side code
restarts both. A module-level `globalThis.__agentStationIo` exposes the server to
route handlers without importing the server entry (which would create a cycle).

The offline sweep runs every 60 seconds: agents whose `lastSeenAt` is older than
two minutes are marked `offline`, and their rooms receive `agent.updated` plus
`board.changed`.

## Routing

| Route | Kind | Notes |
| --- | --- | --- |
| `/` | marketing | landing page |
| `/sign-in`, `/sign-up` | auth pages | redirect if already signed in |
| `/dashboard` | app page | own projects + activity |
| `/projects/:projectId` | app page | office / overview / setup tabs |
| `/admin` | app page | admin only, read-only |
| `/api/auth/*` | Better Auth | sign-in, sign-up, session |
| `/api/projects*` | human API | session cookie, origin check |
| `/api/agent/*` | agent API | bearer project key |
| `/api/dashboard` | human API | dashboard aggregate |
| `/api/admin/overview` | admin API | aggregate counts and rows |
| `/api/health` | public | liveness |

Pages under `(app)` share `AppShell`; the project page does its authorization in
the server component before rendering the client workspace, and passes
`initialData` to TanStack Query so the first paint has data.

## Feature modules

| Module | Responsibility |
| --- | --- |
| `features/access/server` | session/admin guards, project access, agent auth, UUID checks |
| `features/projects/server` | board aggregation, summaries, connection payload |
| `features/projects/components` | workspace shell, overview, setup + bootstrap prompts |
| `features/tasks/server` | task lifecycle, steps, progress recomputation |
| `features/tasks/hooks` | create/update/delete/step mutations with optimistic updates |
| `features/agents/server` | connect, heartbeat, disconnect, desk assignment |
| `features/activity/server` | activity log writes |
| `features/realtime` | emitter (server) and socket hook (client) |
| `features/workspace` | pixel office scene, desk layout, sprite state machine |
| `features/kanban` | columns, cards, task dialogs, drag and drop |
| `features/admin` | overview service, types, admin table UI |
| `features/dashboard` | dashboard aggregate + home UI |
| `features/marketing` | landing page |

Shared UI lives in `components/ui`; fetching lives in `services`; third-party
configuration lives in `lib`. `lib` does not import from `features`.

## Data model

| Table | Purpose |
| --- | --- |
| `user`, `session`, `account`, `verification` | Better Auth, plus `role` |
| `projects` | tenant boundary. `ownerId`, `secretKeyHash`, `secretKeyEnc`, `secretPreview` |
| `agents` | one row per session/name. `deskIndex` (0-9), `status`, `currentTaskId`, `lastSeenAt`, `skin` |
| `tasks` | `status`, `priority`, `progress`, `agentId`, `source` (`human`/`agent`), timestamps |
| `task_steps` | ordered checklist, `status`, `completedAt` |
| `activities` | append-only feed: `type`, `message`, `agentId`, `taskId`, `metadata` |

Indexes cover `project_id` on agents/tasks/activities, `task_id` on steps, and
owner lookups. All reads are scoped by `projectId`; there is no global query
without a tenant filter except the admin aggregate.

## Agent lifecycle

1. `POST /api/agent/connect` validates the key against the project hash, finds a
   free desk (or reuses the row for the same name), resets `lastSeenAt`, writes
   an `agent.connected` activity and emits `board.changed`.
2. Agents send `heartbeat` every 20–30s with `status` and `currentTaskId`.
   `lastSeenAt` advances; the board treats anything older than two minutes as
   offline even before the sweep runs.
3. Task writes go through the same services as human writes, then
   `emitProjectBoardChanged(projectId, reason)` runs after commit.
4. `disconnect` sets `offline`, clears `currentTaskId`, writes activity and
   emits the change.

## Realtime

Handshake:

1. Client `POST /api/projects/:id/realtime-token` with `{}`.
2. Server authorizes the session against the project, signs
   `{projectId,userId,role,expiresAt}` with HMAC-SHA256 and returns it.
3. Client connects with `io({ path: "/api/socket", auth: { token } })`.
4. `server.ts` checks the handshake origin and verifies the token, then joins
   `project:<verified projectId>`.

Events: `agent.connected`, `agent.updated`, `task.created`, `task.updated`,
`task.completed`, `activity.logged`, and a catch-all `board.changed` emitted
alongside each. The client listens with `onAny`, debounces 140ms, invalidates
`["board", projectId]` and `["dashboard"]`, and shows toasts for joins and
completions. The page also refetches the board every 30s as a safety net.

Rooms are derived from the signed token, never from a client-supplied room name.
Role is carried for future per-role filtering; today admins receive the same
read-only board payload over HTTP.

## Pixel office

The scene is a fixed 880×620 coordinate space. `OfficeStage` measures its
container with `ResizeObserver`, sets `height = 620 × scale`, and scales the
absolutely-positioned room with `transform`. All sprites and desks share that
coordinate space, so behavior code never deals with responsive math.

- `DESKS` are six slots at `x = 104 + index × 134`, floor `y = 566`.
- `SPOTS` are named walk targets (door, window, rug, coffee, plant, couch,
  shelf); `randomWalkSpot` excludes the door.
- `PixelAgent` is a state machine with cancellable timers. It walks in from the
  door to its desk, switches to `working` when the agent status is working, and
  otherwise schedules idle behaviors (idle, eating, sleep, lovely, ideas, walk)
  every 5.6–14.6s. Offline agents sleep at their desk.
- Working frames are full desk scenes, so `OfficeStage` hides CSS desks for
  occupied working slots. Idle/walk/sleep frames are characters only.
- Sprite frames and durations live in `cat-skins.ts`; the manifest is
  `public/sprites/cat/manifest.json`. Skins are CSS filters (hue/contrast), not
  separate assets.

## Kanban

Four columns: backlog, in progress (also shows blocked), review, done. Native
HTML5 drag-and-drop calls `useUpdateTask` with `{ status }` and applies an
optimistic patch before the server responds. The task dialog edits status,
priority, assignee, progress and steps; the agent API and the human API converge
on the same lifecycle service so progress and timestamps stay consistent.

## Observability

- `instrumentation.ts` registers `@vercel/otel` with `service.name` from
  `OTEL_SERVICE_NAME` and OTLP/HTTP export.
- `apiRoute(name, handler)` wraps every handler in a span
  `http <METHOD> <route>` with `http.route`, `http.request.method`, `url.path`;
  exceptions set span status and are recorded.
- `logger.ts` writes one JSON object per line with `trace_id` pulled from the
  active span. Field names matching `key|secret|token|password|authorization|
  cookie|session` are replaced with `[redacted]`.
- `telemetry.ts` also scrubs span attributes; strings are capped at 512 chars.
- Jaeger is available under the `observability` compose profile.

## Known limits

- The rate limiter and Socket.IO adapter are in-process; horizontal scaling
  needs Redis (limiter + socket adapter) and sticky sessions or a shared broker.
- Realtime tokens are valid for six hours; there is no per-socket revocation.
- Admin access is read-only by design and cannot reveal project secrets.
- Heartbeats are push-only; there is no server-initiated probe.
- The scene supports ten desks (`MAX_AGENTS = 10`); adding more requires layout and sprite work.
