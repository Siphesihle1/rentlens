import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Lock } from "lucide-react";

export function PhaseEmpty({
  phase,
  icon: Icon,
  title,
  description,
  steps,
  primary,
  secondary,
}: {
  phase: string;
  icon: LucideIcon;
  title: string;
  description: string;
  steps: { title: string; body: string }[];
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-10">
      <div className="pointer-events-none absolute inset-0 bg-grid-soft opacity-50" />
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-ochre/10 blur-3xl" />
      <div className="relative max-w-2xl">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest">
            <Icon className="h-5 w-5" />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            <Lock className="h-3 w-3" /> {phase}
          </span>
        </div>
        <h2 className="mt-5 font-display text-[2rem] font-medium leading-tight text-ink sm:text-[2.35rem]">{title}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{description}</p>

        {primary || secondary ? (
          <div className="mt-7 flex flex-wrap gap-3">
            {primary ? (
              <Link
                href={primary.href}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-cream shadow-[0_10px_24px_-14px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98]"
              >
                {primary.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
            {secondary ? (
              <Link
                href={secondary.href}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition hover:border-moss/40 hover:bg-cream active:scale-[0.98]"
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <ol className="relative mt-9 grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-dashed border-line-strong bg-cream/60 p-4">
            <span className="font-display text-lg font-semibold text-line-strong">0{index + 1}</span>
            <p className="mt-1 text-sm font-semibold text-ink">{step.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
