import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  Fingerprint,
  KeyRound,
  Radio,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Waypoints,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/ui/logo";

const agents = ["Claude Code", "Codex", "OpenCode", "Cursor", "Antigravity"];

const features = [
  {
    icon: Waypoints,
    title: "A pipeline, not a log",
    body: "Each session opens a task, breaks it into steps and moves it across the board. You watch progress instead of tailing a terminal.",
    accent: "text-lime",
  },
  {
    icon: Sparkles,
    title: "The floor tells the story",
    body: "Pixel cats walk to their desk, type, snack and nap. Working, idle and offline are visible at a glance.",
    accent: "text-amber",
  },
  {
    icon: Fingerprint,
    title: "One project, one boundary",
    body: "Project-scoped keys, RBAC and tenant isolation by default. Admins see usage, never another customer's secrets.",
    accent: "text-cyan",
  },
];

const steps = [
  {
    n: "01",
    title: "Create a station",
    body: "Spin up a project. You get a private key and a project ID.",
  },
  {
    n: "02",
    title: "Connect the agent",
    body: "Paste the bootstrap prompt or add the universal MCP bridge to Claude Code, Codex or OpenCode.",
  },
  {
    n: "03",
    title: "Watch the floor",
    body: "Tasks stream in over WebSocket. The cat walks to its desk and gets to work.",
  },
];

function MiniOffice() {
  return (
    <div className="relative overflow-hidden border border-line bg-ink-900 shadow-[10px_10px_0_#000]">
      <div className="flex items-center justify-between border-b border-line bg-ink-950/80 px-3 py-2">
        <span className="font-pixel text-[8px] tracking-[0.08em] text-muted">
          STATION / 01
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-lime">
          <span className="size-1.5 animate-blink bg-lime" />
          live
        </span>
      </div>
      <div className="room-wall relative h-[330px] overflow-hidden sm:h-[390px]">
        <div className="absolute left-5 top-4 flex gap-1.5">
          {["#ff7f6e", "#ffc46b", "#c9f45c"].map((color) => (
            <span
              key={color}
              className="size-2 border border-black/30"
              style={{ background: color }}
            />
          ))}
        </div>
        <div className="absolute inset-x-5 top-12 h-24 border-2 border-ink-950 bg-[#0a1522] p-2">
          <div className="relative h-full overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(112,230,238,0.28),transparent_45%)]" />
            <div className="absolute bottom-0 left-0 right-0 h-8 bg-[#0d1a20]">
              <div className="absolute bottom-0 left-2 h-5 w-2 bg-[#1c3038]" />
              <div className="absolute bottom-0 left-7 h-8 w-3 bg-[#15262e]" />
              <div className="absolute bottom-0 right-8 h-6 w-2 bg-[#1c3038]" />
              <div className="absolute bottom-0 right-3 h-10 w-3 bg-[#15262e]" />
            </div>
            <div className="absolute right-5 top-3 size-4 bg-[#e7f7c9] shadow-[0_0_18px_rgba(231,247,201,0.55)]" />
          </div>
        </div>
        <div className="absolute right-5 top-4 rotate-2 border border-line bg-surface px-2 py-1 font-pixel text-[6px] text-lime">
          SHIP IT
        </div>
        <div className="room-floor absolute inset-x-0 bottom-0 h-[190px] border-t-4 border-ink-950">
          <div className="absolute bottom-4 left-1/2 h-24 w-[75%] -translate-x-1/2 border-2 border-black/35 bg-[#25313a]/80">
            <div className="absolute inset-1 border border-lime/20" />
          </div>

          <div className="absolute bottom-[72px] left-[12%] w-[132px]">
            <div className="relative h-[104px]">
              <Image
                src="/sprites/cat/working-2.png"
                alt="Pixel cat working at a laptop"
                width={187}
                height={196}
                unoptimized
                className="image-pixel absolute bottom-0 left-1/2 w-[124px] -translate-x-1/2 drop-shadow-[0_6px_0_rgba(0,0,0,0.25)]"
              />
            </div>
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 border border-lime/30 bg-ink-950/90 px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-lime shadow-pixel-sm">
              build / 64%
            </div>
          </div>

          <div className="absolute bottom-[58px] right-[13%] w-[150px]">
            <div className="relative h-[110px]">
              <Image
                src="/sprites/cat/ideas-0.png"
                alt="Pixel cat having an idea"
                width={148}
                height={173}
                unoptimized
                className="image-pixel absolute bottom-2 left-1/2 w-[84px] -translate-x-1/2 animate-bob"
              />
              <div className="absolute -right-2 top-0 border border-amber/40 bg-ink-950/90 px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-amber shadow-pixel-sm">
                reviewing
              </div>
            </div>
            <div className="desk relative mx-auto h-4 w-[136px] border-2 border-ink-950" />
          </div>

          <div className="absolute bottom-3 left-[38%] flex items-end gap-2">
            <Image
              src="/sprites/cat/sleep-0.png"
              alt="Pixel cat sleeping on the floor"
              width={179}
              height={140}
              unoptimized
              className="image-pixel w-[92px] opacity-90"
            />
            <span className="mb-5 font-pixel text-[8px] text-muted">zZ</span>
          </div>

          <div className="absolute bottom-5 right-[4%]">
            <div className="mb-1 border border-line bg-ink-950/80 px-2 py-1 font-mono text-[8px] text-cyan">
              2 online
            </div>
            <div className="h-10 w-8 border-2 border-ink-950 bg-[#2a3a2d]">
              <div className="mx-auto mt-2 h-6 w-1 bg-[#3f5a40]" />
            </div>
          </div>
        </div>
        <div className="absolute left-4 top-40 flex flex-col gap-1.5">
          <div className="border border-line bg-ink-950/85 px-2 py-1.5 font-mono text-[8px] text-muted">
            <span className="text-lime">01</span> task.created
          </div>
          <div className="border border-line bg-ink-950/85 px-2 py-1.5 font-mono text-[8px] text-muted">
            <span className="text-cyan">02</span> agent.working
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line bg-ink-950/80 px-3 py-2.5">
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
          pixel floor · realtime
        </span>
        <span className="flex -space-x-1">
          {["working-1", "idle-2", "walking-3"].map((sprite) => (
            <span
              key={sprite}
              className="flex size-7 items-center justify-center border border-line bg-surface-2"
            >
              <Image
                src={`/sprites/cat/${sprite}.png`}
                alt=""
                width={90}
                height={90}
                unoptimized
                className="image-pixel size-6 object-contain"
              />
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <main id="main" className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-40" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/sign-in"
            className="px-2 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition hover:text-fog"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="border border-lime bg-lime px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-950 shadow-pixel-sm transition hover:bg-lime-bright"
          >
            Start free
          </Link>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pt-16">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 border border-line bg-surface/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
            <Radio className="size-3 text-lime" />
            agent operations, on the floor
          </div>
          <h1 className="text-balance text-[42px] font-bold leading-[1.04] tracking-[-0.035em] text-fog sm:text-[58px]">
            Give every coding session{" "}
            <span className="relative whitespace-nowrap text-lime">
              a desk.
              <span className="absolute -bottom-1 left-0 h-1 w-full bg-lime/30" />
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-[15px] leading-7 text-muted">
            Agent Station turns Claude Code, Codex and OpenCode into a live
            office. Tasks move across a kanban, progress arrives over WebSocket,
            and pixel agents show you who is working, walking or asleep.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/sign-up"
              className="inline-flex h-12 items-center gap-2 border border-lime bg-lime px-5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink-950 shadow-[4px_4px_0_#000] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-lime-bright hover:shadow-[2px_2px_0_#000]"
            >
              Open your station <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex h-12 items-center gap-2 border border-line bg-surface-2 px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-fog transition hover:border-lime/40 hover:text-lime"
            >
              <Terminal className="size-4" /> I have a key
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
            <span className="flex items-center gap-1.5">
              <Check className="size-3 text-lime" /> one key per project
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="size-3 text-lime" /> realtime websocket
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="size-3 text-lime" /> universal MCP
            </span>
          </div>
          <div className="mt-10 border-t border-line pt-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-dim">
              connects with
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {agents.map((agent) => (
                <span
                  key={agent}
                  className="border border-line bg-surface/60 px-2 py-1 font-mono text-[9px] text-muted"
                >
                  {agent}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="mb-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
            <span>live preview</span>
            <span>01 / 10 desks</span>
          </div>
          <MiniOffice />
          <div className="absolute -bottom-5 -left-3 hidden border border-lime/30 bg-ink-950 px-3 py-2 font-mono text-[9px] text-lime shadow-pixel-sm sm:block">
            <span className="mr-2 inline-block size-1.5 animate-blink bg-lime" />
            task.completed · just now
          </div>
        </div>
      </section>

      <section className="relative border-y border-line bg-ink-900/60">
        <div className="mx-auto grid max-w-6xl gap-0 px-5 sm:px-8 md:grid-cols-3">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className={`px-0 py-8 md:px-6 md:py-10 ${
                index > 0 ? "border-t border-line md:border-l md:border-t-0" : ""
              }`}
            >
              <feature.icon className={`size-5 ${feature.accent}`} />
              <h2 className="mt-4 font-pixel text-[10px] uppercase leading-relaxed tracking-[0.06em] text-fog">
                {feature.title}
              </h2>
              <p className="mt-4 max-w-sm font-mono text-[12px] leading-6 text-muted">
                {feature.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <Badge tone="lime">HOW IT WORKS</Badge>
            <h2 className="mt-5 text-balance text-3xl font-bold leading-tight tracking-[-0.03em] text-fog sm:text-4xl">
              From project to first task in one prompt.
            </h2>
            <p className="mt-4 max-w-md font-mono text-[12px] leading-6 text-muted">
              No terminal scraping. No guessing. The agent announces itself,
              opens a task and keeps the board in sync through a signed API.
            </p>
            <div className="mt-8 border border-line bg-surface/60 p-4">
              <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
                <ShieldCheck className="size-3 text-lime" /> security baseline
              </div>
              <div className="mt-3 grid gap-2 font-mono text-[10px] text-muted sm:grid-cols-2">
                <span>OWASP ASVS controls</span>
                <span>Tenant-scoped queries</span>
                <span>HMAC realtime tokens</span>
                <span>OpenTelemetry traces</span>
              </div>
            </div>
          </div>
          <ol className="relative space-y-0">
            {steps.map((step, index) => (
              <li
                key={step.n}
                className="grid grid-cols-[48px_1fr] gap-5 border-b border-line py-6 first:pt-0"
              >
                <span className="font-pixel text-[10px] text-lime">{step.n}</span>
                <div>
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-fog">
                    {step.title}
                  </h3>
                  <p className="mt-2 font-mono text-[12px] leading-6 text-muted">
                    {step.body}
                  </p>
                  {index === 2 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge tone="lime">
                        <Users className="size-2.5" /> 6 agents / project
                      </Badge>
                      <Badge tone="cyan">
                        <KeyRound className="size-2.5" /> scoped key
                      </Badge>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="relative border-t border-line bg-[#0b1113]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-fog">
              Ready to put your agents to work?
            </h2>
            <p className="mt-2 font-mono text-[11px] text-muted">
              Set up your first station in under two minutes.
            </p>
          </div>
          <Link
            href="/sign-up"
            className="inline-flex h-12 items-center gap-2 border border-lime bg-lime px-5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink-950 shadow-[4px_4px_0_#000] transition hover:bg-lime-bright"
          >
            Create your station <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 font-mono text-[9px] uppercase tracking-[0.14em] text-dim sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© {new Date().getFullYear()} Agent Station</span>
        <div className="flex gap-5">
          <Link href="/agent-monitor-skill.md" className="hover:text-fog">
            Skill manifest
          </Link>
          <Link href="/sign-in" className="hover:text-fog">
            Sign in
          </Link>
        </div>
      </footer>
    </main>
  );
}
