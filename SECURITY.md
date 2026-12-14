# Security

Agent Station is a multi-tenant SaaS. Tenants are users; the unit of isolation is
a **project** (a "station"). This document describes the controls that exist,
where they live in the code, and the known gaps.

The target baseline is **OWASP ASVS 5.0 Level 2** for the web surface and the
agent API. This is a mapping, not a certification.

## Threat model

Assets:

- account credentials and sessions
- project data: tasks, steps, activity, agent names
- project API keys (`as_live_…`) that grant agent access
- realtime channel access to a project room

Adversaries:

- an anonymous internet client
- an authenticated user trying to read another tenant's data
- a leaked or stolen project API key
- a malicious agent session with a valid key
- an admin account (read-only by policy)

Out of scope for the current single-node build: database-at-rest encryption,
network-level isolation, and protection from a compromised host.

## Authentication

| Principal | Mechanism | Code |
| --- | --- | --- |
| Human user | Better Auth email + password, HTTP-only session cookie | `src/lib/auth.ts`, `src/lib/session.ts` |
| Agent | Project API key bearer token + `X-Project-Id` + `X-Agent-Id` | `src/features/access/server/guards.ts` |
| Realtime client | HMAC-signed, project-scoped token over the session-authenticated endpoint | `src/lib/security/realtime-token.ts` |
| Admin | `role = "admin"` from `ADMIN_EMAILS` at account creation | `src/lib/auth.ts`, `scripts/promote-admin.ts` |

- Passwords are hashed by Better Auth; the app never stores or logs them.
- Sessions are HTTP-only, `SameSite=Lax`, secure in production, with a seven-day
  lifetime.
- The agent API key is **not** the session cookie. Cookie auth is never accepted
  on `/api/agent/*`.

### Agent key lifecycle

1. Generated per project: `as_live_<projectTag>_<32 random bytes base64url>`.
2. Stored as a SHA-256 hash (verification) and an AES-256-GCM ciphertext
   (display), both derived from `BETTER_AUTH_SECRET`.
3. Verified with `crypto.timingSafeEqual` on the SHA-256 digests.
4. Returned in plaintext only to the project owner through the board response.
5. Rotation is an authenticated, rate-limited owner action; the old key stops
   working immediately.

Admins never receive the plaintext key: `getBoardData` returns
`connection: null` for non-owners.

## Authorization and tenant isolation

`requireProjectAccess(projectId, { write })` is the single gate for human
requests:

- owner → full access
- admin → read-only access
- anyone else → **404**, never 403, so project existence does not leak

`requireProjectApiKey` resolves the project from the header and compares the
key; `authenticateAgent` additionally requires an agent row that belongs to that
project. Every query is scoped by `projectId`, so an agent cannot touch another
project's tasks with a stolen `taskId`.

The admin overview aggregates counts only and is protected by `requireAdmin`.

## Input validation and output handling

- Every JSON body is parsed with a Zod schema through `parseJson`; unknown keys
  are rejected by strict schemas.
- Path parameters are validated as UUIDs (`assertUuidParam`) before any query.
- Titles, descriptions and notes have bounded lengths.
- React escapes rendered strings; there is no `dangerouslySetInnerHTML` in the
  app.
- API errors return a stable shape (`code`, `message`, `traceId`) without stack
  traces or SQL detail.

## CSRF and browser boundary

- Session-authenticated mutations call `assertSameOrigin`: the `Origin` header
  must match `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL`, or `Sec-Fetch-Site` must
  be `same-origin`/`none`.
- Cookies are `SameSite=Lax`, so cross-site form posts do not carry them.
- Agent routes are bearer-token only and ignore cookies.
- The realtime handshake verifies a signed token, not a cookie.

## Realtime channel

- `POST /api/projects/:id/realtime-token` requires session access to the project
  and is rate-limited.
- The token payload contains `projectId`, `userId`, `role`, `expiresAt` and is
  signed with HMAC-SHA256; verification uses a constant-time compare and rejects
  expired tokens.
- The socket joins exactly one room, `project:<id>`, taken from the verified
  token. The client never chooses its room.
- Revocation model: tokens live up to six hours; rotating the project key does
  not revoke open sockets. Board data is re-authorized on every HTTP refetch.

## Secrets and cryptography

| Secret | Storage |
| --- | --- |
| `BETTER_AUTH_SECRET` | environment only; also the KDF/HMAC root |
| Project API key | SHA-256 hash + AES-256-GCM ciphertext |
| Session token | Better Auth session table, cookie holds the token |
| Realtime token | client memory only, never persisted |

- AES-256-GCM uses a random 96-bit IV per secret and a 128-bit auth tag.
- No secret is written to logs or spans: `logger.ts` and `telemetry.ts` redact
  keys matching `key|secret|token|password|authorization|cookie|session`.

## Browser hardening

Set globally in `next.config.ts`:

- `Content-Security-Policy`: `default-src 'self'`; scripts self + inline/eval
  (required by Next dev; tighten for production); `connect-src 'self' ws: wss:`;
  `frame-ancestors 'none'`; `object-src 'none'`; `base-uri 'self'`;
  `form-action 'self'`.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` denies camera, microphone, geolocation and payment,
  `Cross-Origin-Opener-Policy: same-origin`.
- API responses use `Cache-Control: no-store`.

## Abuse resistance

The limiter is an in-memory fixed window keyed by route + principal
(`src/lib/security/rate-limit.ts`). Representative limits per minute:

| Surface | Limit |
| --- | --- |
| Agent connect | 60 / project |
| Heartbeat | 240 / agent |
| Agent task or step update | 240 / agent |
| Board read | 240 / user |
| Task create | 120 / user |
| Project create | 20 / hour / user |
| Key rotation | 10 / hour / user |
| Realtime token | 60 / user |

Better Auth also limits `/sign-in/email` to 8/minute and `/sign-up/email` to
5 per five minutes per IP.

Known limitation: the limiter is per process. A multi-instance deployment needs
a shared store (Redis) before these numbers mean anything globally.

## Logging and telemetry

- JSON logs include `timestamp`, `level`, `service`, `env`, `event`, optional
  `trace_id`, and scrubbed fields.
- HTTP handlers run inside OpenTelemetry spans named `http <METHOD> <route>` with
  `http.route`, `http.request.method` and `url.path` attributes.
- Exceptions are recorded on spans and returned with a trace id, but without
  internal detail.
- User-provided task text is never used as a span attribute or log field name.

## ASVS mapping (selected controls)

| ASVS area | Control | Status |
| --- | --- | --- |
| V1 Encoding | React escaping, Zod validation, no HTML injection sinks | implemented |
| V2 Validation | strict schemas, UUID checks, bounded lengths | implemented |
| V3 Web frontend | CSP, no framing, nosniff, no third-party scripts | implemented |
| V4 API | JSON-only, stable error envelope, no mass assignment | implemented |
| V5 File handling | only static bridge files are served; no uploads | n/a |
| V6 Authentication | Better Auth sessions, password hashing | implemented |
| V7 Session | HTTP-only, SameSite=Lax, expiry, server-side sessions | implemented |
| V8 Authorization | central guard, 404 isolation, admin read-only | implemented |
| V9 Tokens | HMAC realtime token, hashed API keys, constant-time compare | implemented |
| V10 OAuth/OIDC | not used | n/a |
| V11 Cryptography | AES-256-GCM, SHA-256, scrypt KDF, random IVs | implemented |
| V12 Communication | HTTPS assumed at the edge; secure cookies in prod | deploy responsibility |
| V13 Configuration | secrets in env, no secrets in client bundle | implemented |
| V14 Data protection | tenant scoping, redacted logs, no key exposure to admins | implemented |
| V15 Secure coding | typed boundaries, central error handling | implemented |
| V16 Logging | structured logs, trace ids, no sensitive fields | implemented |
| V17 WebRTC | not used | n/a |

## Operational guidance

- Rotate `BETTER_AUTH_SECRET` only with a migration plan: it protects both
  session signing and project key encryption.
- Serve production over HTTPS and set `BETTER_AUTH_URL` /
  `NEXT_PUBLIC_APP_URL` to the public origin so origin checks work.
- Tighten the CSP for production (`'unsafe-eval'` is only needed for dev).
- Keep Postgres off the public internet; the compose mapping is for local use.
- Back up the database; there is no soft-delete recovery for projects or tasks.

## Reporting

This is a local project without a public disclosure program. If you deploy it,
add a security contact here and route reports to it.
