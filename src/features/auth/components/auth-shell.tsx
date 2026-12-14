import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";
import { Radio, ShieldCheck } from "lucide-react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-[0.92fr_1.08fr]">
      <div className="relative flex flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-25" />
        <div className="relative flex items-center justify-between">
          <Link href="/" aria-label="Agent Station home">
            <Logo />
          </Link>
          <Link
            href="/"
            className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim transition hover:text-fog"
          >
            back to site
          </Link>
        </div>
        <div className="relative flex flex-1 items-center py-12">
          <div className="w-full max-w-[420px]">
            <Badge tone="lime">
              <Radio className="size-2.5" /> secure session
            </Badge>
            <h1 className="mt-5 text-3xl font-bold tracking-[-0.035em] text-fog sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 font-mono text-[12px] leading-6 text-muted">
              {subtitle}
            </p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 font-mono text-[11px] text-muted">{footer}</div>
          </div>
        </div>
        <p className="relative font-mono text-[9px] uppercase tracking-[0.14em] text-dim">
          protected by scoped sessions · rate limited · audited
        </p>
      </div>

      <div className="relative hidden overflow-hidden border-l border-line bg-[#0b1014] lg:block">
        <div className="room-wall absolute inset-0" />
        <div className="room-floor absolute inset-x-0 bottom-0 h-[46%] border-t-4 border-ink-950" />

        <div className="absolute left-10 top-8 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-dim">
          <span className="size-1.5 animate-blink bg-lime" />
          the floor is open
        </div>

        <div className="absolute inset-x-12 top-24 border-2 border-ink-950 bg-[#081018] p-3 shadow-[8px_8px_0_#000]">
          <div className="relative h-44 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_25%,rgba(201,244,92,0.16),transparent_38%),radial-gradient(circle_at_25%_70%,rgba(112,230,238,0.1),transparent_45%)]" />
            <div className="absolute bottom-0 left-0 right-0 h-14 bg-[#0b171d]">
              <div className="absolute bottom-0 left-8 h-8 w-3 bg-[#15262e]" />
              <div className="absolute bottom-0 left-16 h-12 w-4 bg-[#101f26]" />
              <div className="absolute bottom-0 right-20 h-9 w-3 bg-[#15262e]" />
              <div className="absolute bottom-0 right-10 h-14 w-4 bg-[#101f26]" />
            </div>
            <div className="absolute right-8 top-5 size-5 bg-[#e7f7c9] shadow-[0_0_22px_rgba(231,247,201,0.6)]" />
            <div className="absolute left-5 top-6 font-pixel text-[9px] leading-relaxed text-lime">
              WORK
              <br />
              IN
              <br />
              PUBLIC
            </div>
          </div>
        </div>

        <div className="absolute bottom-[20%] left-[16%]">
          <Image
            src="/sprites/cat/working-3.png"
            alt="Pixel cat typing at a laptop"
            width={187}
            height={196}
            unoptimized
            priority
            className="image-pixel w-[180px] drop-shadow-[0_10px_0_rgba(0,0,0,0.25)]"
          />
        </div>
        <div className="absolute bottom-[14%] right-[12%]">
          <Image
            src="/sprites/cat/sleep-0.png"
            alt="Pixel cat sleeping"
            width={179}
            height={140}
            unoptimized
            className="image-pixel w-[150px] opacity-90"
          />
          <span className="absolute -top-4 right-0 font-pixel text-[10px] text-muted">
            zZ
          </span>
        </div>
        <div className="absolute bottom-[42%] right-[18%] border border-line bg-ink-950/90 px-3 py-2 font-mono text-[10px] text-muted shadow-pixel-sm">
          <span className="text-lime">✓</span> task.completed
          <span className="ml-2 text-dim">just now</span>
        </div>

        <div className="absolute inset-x-10 bottom-8 flex items-end justify-between gap-4">
          <blockquote className="max-w-sm">
            <p className="text-lg font-bold leading-snug tracking-[-0.02em] text-fog">
              “I stopped guessing what my agents were doing.”
            </p>
            <footer className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
              a very tired staff engineer
            </footer>
          </blockquote>
          <div className="flex items-center gap-2 border border-line bg-ink-950/80 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
            <ShieldCheck className="size-3.5 text-lime" />
            owasp / otel
          </div>
        </div>
      </div>
    </main>
  );
}
