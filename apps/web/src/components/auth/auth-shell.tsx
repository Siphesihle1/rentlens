import Link from "next/link";
import { Check, Lock, Quote } from "lucide-react";
import { Logo } from "@/components/logo";
import type { ReactNode } from "react";

const POINTS = [
  "Describe your ideal rental in plain language",
  "Every must-have stays mandatory — nothing is silently relaxed",
  "Built for all nine provinces, with ZAR budgets and map-radius searches",
];

export function AuthShell({
  children,
  eyebrow,
  title,
  subtitle,
}: {
  children: ReactNode;
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex min-h-screen bg-paper">
      {/* Brand panel */}
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-forest p-10 text-cream lg:flex xl:w-[48%] xl:p-14">
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.18]" />
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-ochre/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-moss/40 blur-3xl" />

        <div className="relative">
          <Logo variant="light" href="/" showTagline />
        </div>

        <div className="relative max-w-md animate-fade-up">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ochre">
            Tenant-side rental intelligence
          </p>
          <h2 className="mt-4 font-display text-[2.6rem] font-medium leading-[1.08] text-cream text-balance">
            Stop searching.
            <br />
            Start seeing clearly.
          </h2>
          <ul className="mt-7 space-y-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-[15px] leading-snug text-sage/90">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ochre/20 text-ochre">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-2xl border border-cream/10 bg-pine/60 p-5 backdrop-blur-sm">
            <Quote className="h-4 w-4 text-ochre" />
            <p className="mt-3 text-sm leading-relaxed text-sage/85">
              &ldquo;Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It
              must have a balcony or private garden and good security.&rdquo;
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-cream">2 beds</span>
              <span className="rounded-full bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-cream">
                ≤ R11 000
              </span>
              <span className="rounded-full bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-cream">
                10 km of Midrand
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-ochre/20 px-2.5 py-1 text-[11px] font-semibold text-ochre">
                <Lock className="h-3 w-3" /> Mandatory stays mandatory
              </span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-sage/55">
          Phase 1 · Search profiles &amp; preferences ·{" "}
          <Link href="/" className="underline decoration-sage/30 underline-offset-4 transition hover:text-cream">
            Back to home
          </Link>
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex w-full flex-1 flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between lg:hidden">
          <Logo showTagline />
          <Link href="/" className="text-sm font-semibold text-muted transition hover:text-forest">
            Home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="animate-fade-up">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-moss">{eyebrow}</p>
            <h1 className="mt-3 font-display text-4xl font-medium leading-tight text-ink">{title}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
