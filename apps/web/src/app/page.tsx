import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CircleDot,
  Compass,
  FileSearch,
  Layers,
  Lock,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/logo";

const STEPS = [
  {
    number: "01",
    title: "Describe it like you'd tell a friend",
    body: "Type your brief in plain language — “two-bed near Midrand under R11k, must have a balcony or garden, avoid maintenance complaints.” No forms to wrestle with first.",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "See exactly what RentLens understood",
    body: "Your brief becomes a structured profile: areas, budget, bedrooms, property types, mandatory must-haves, preferences and dealbreakers — with every assumption and open question shown for you to confirm or edit.",
    icon: FileSearch,
  },
  {
    number: "03",
    title: "Save it once, use it everywhere",
    body: "Every profile persists in your dashboard alongside search results, your shortlist, enquiries and viewings — so nothing gets lost between platforms or estate agents.",
    icon: Layers,
  },
];

const FEATURES = [
  {
    title: "Must-haves stay must-haves",
    body: "Mandatory criteria and dealbreakers are stored separately from preferences. RentLens never silently relaxes a hard requirement to make more listings fit.",
    icon: Lock,
  },
  {
    title: "Nationwide, not just the big metros",
    body: "All nine provinces, with municipalities, cities, towns, suburbs and map-radius search areas — from Johannesburg and Cape Town to smaller towns and rural areas.",
    icon: Compass,
  },
  {
    title: "South African by default",
    body: "Monthly budgets in rand, local property types like townhouses, cluster homes and granny flats, plus the amenities and concerns that actually matter here.",
    icon: BadgeCheck,
  },
];

const ROADMAP = [
  {
    phase: "Phase 1",
    title: "Search profiles & preferences",
    detail: "Natural-language parsing, structured profile editor, dashboard shell, auth.",
    state: "live",
  },
  {
    phase: "Phase 2",
    title: "Cross-platform listing ingestion",
    detail: "Property24, Rental Property, TikTok and Facebook Marketplace adapters behind one ListingSource interface.",
    state: "next",
  },
  {
    phase: "Phase 3–4",
    title: "Deduplication, filtering & affordability",
    detail: "Canonical properties, match states and transparent total-cost breakdowns.",
    state: "later",
  },
  {
    phase: "Phase 5–7",
    title: "Due diligence, availability & viewings",
    detail: "Evidence-backed review summaries, agent enquiries and calendar-coordinated viewings.",
    state: "later",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ambient background */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[860px] bg-gradient-to-b from-[#edf3ee] via-paper to-paper" />
      <div className="pointer-events-none absolute -right-40 top-[-120px] h-[520px] w-[520px] rounded-full bg-ochre/15 blur-3xl" />
      <div className="pointer-events-none absolute left-[-180px] top-[260px] h-[460px] w-[460px] rounded-full bg-sage/70 blur-3xl" />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo showTagline />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-ink-soft md:flex">
          <a href="#how-it-works" className="transition hover:text-forest">
            How it works
          </a>
          <a href="#coverage" className="transition hover:text-forest">
            Coverage
          </a>
          <a href="#roadmap" className="transition hover:text-forest">
            Roadmap
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-forest/[0.06] hover:text-forest"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-cream shadow-[0_10px_24px_-14px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98]"
          >
            Get started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:pt-16">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-moss/20 bg-surface/80 px-3.5 py-1.5 text-xs font-semibold text-forest shadow-card backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-moss/50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-moss" />
            </span>
            Phase 1 is live — search profiles &amp; preferences
          </span>

          <h1 className="mt-6 font-display text-[3.1rem] font-medium leading-[0.98] tracking-tight text-ink sm:text-6xl lg:text-[4.4rem]">
            Rent with your
            <br />
            eyes{" "}
            <span className="relative inline-block">
              <span className="relative z-10">wide open.</span>
              <svg
                className="absolute -bottom-2 left-0 z-0 w-full"
                height="14"
                viewBox="0 0 260 14"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 10.5C60 3 150 2 257 7.5"
                  fill="none"
                  stroke="#E0A13C"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-ink-soft text-pretty">
            Finding a home in South Africa shouldn&apos;t be a second full-time job. RentLens turns your rental brief
            into a crystal-clear search profile — separating the{" "}
            <strong className="font-semibold text-ink">must-haves</strong> from the{" "}
            <strong className="font-semibold text-ink">nice-to-haves</strong> — then builds discovery, due diligence,
            availability checks and viewings around it.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex h-13 items-center gap-2.5 rounded-full bg-forest px-7 text-[15px] font-semibold text-cream shadow-[0_16px_32px_-16px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98]"
            >
              Build your search profile
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-13 items-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-[15px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream active:scale-[0.98]"
            >
              Sign in
              <ArrowUpRight className="h-4 w-4 text-muted" />
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-moss" /> All 9 provinces
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-moss" /> Budgets in ZAR
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-moss" /> Mandatory never relaxed
            </span>
          </div>
        </div>

        {/* Hero visual: brief → profile */}
        <div className="relative animate-fade-up [animation-delay:120ms]">
          <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-grid-soft opacity-70" />
          <div className="relative mx-auto max-w-[30rem]">
            {/* brief card */}
            <div className="relative z-10 -rotate-1 rounded-3xl border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-moss">
                  <MessageSquare className="h-3.5 w-3.5" /> Your brief
                </span>
                <span className="rounded-full bg-forest/[0.05] px-2.5 py-1 text-[10px] font-semibold text-muted">
                  Plain language
                </span>
              </div>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
                &ldquo;Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It
                must have a balcony or private garden and good security. Avoid complexes with recurring maintenance or
                water-supply complaints.&rdquo;
              </p>
            </div>

            {/* connector */}
            <div className="relative z-0 mx-auto -my-2 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper shadow-card">
              <Sparkles className="h-5 w-5 text-ochre" />
            </div>

            {/* profile card */}
            <div className="relative z-10 rotate-[1.2deg] rounded-3xl border border-forest/10 bg-forest p-6 text-cream shadow-lift">
              <div className="pointer-events-none absolute inset-0 rounded-3xl bg-dots opacity-[0.12]" />
              <div className="relative flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ochre">
                  <CircleDot className="h-3.5 w-3.5" /> Structured profile
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ochre/20 px-2.5 py-1 text-[10px] font-bold text-ochre">
                  <Lock className="h-3 w-3" /> Never relaxed
                </span>
              </div>
              <h3 className="relative mt-3 font-display text-2xl font-medium text-cream">
                Midrand 2-bed under R11 000
              </h3>

              <div className="relative mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-pine/60 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/60">Where</p>
                  <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-cream">
                    <CircleDot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ochre" /> Within 10 km of Midrand
                  </p>
                </div>
                <div className="rounded-2xl bg-pine/60 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/60">Budget</p>
                  <p className="mt-1.5 text-[13px] font-semibold text-cream">
                    ≤ R11 000 <span className="font-medium text-sage/60">/ month</span>
                  </p>
                </div>
                <div className="rounded-2xl bg-pine/60 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/60">Size &amp; type</p>
                  <p className="mt-1.5 text-[13px] font-semibold text-cream">2 beds · Apartment or townhouse</p>
                </div>
                <div className="rounded-2xl bg-pine/60 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/60">Move-in</p>
                  <p className="mt-1.5 text-[13px] font-semibold text-cream">1 Mar 2027</p>
                </div>
              </div>

              <div className="relative mt-5 space-y-3.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ochre">Must have</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["Balcony", "Private garden", "Secure complex"].map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-cream"
                      >
                        <Check className="h-3 w-3 text-ochre" strokeWidth={3} /> {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/60">Dealbreakers</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["Maintenance complaints", "Water-supply complaints"].map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-clay/40 bg-clay/15 px-2.5 py-1 text-[11px] font-semibold text-[#f3c4b1]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* floating note */}
            <div className="absolute -right-3 -top-5 z-20 hidden rotate-3 items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink shadow-pop sm:flex">
              <Sparkles className="h-4 w-4 text-ochre" />2 assumptions to confirm
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">How it works</p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
            From a messy brief to a search you can trust.
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-muted">
            Phase 1 gives you the foundation: a profile that captures what you actually need — and shows its work.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="group relative rounded-3xl border border-line bg-surface p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage text-forest transition group-hover:bg-forest group-hover:text-cream">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-2xl font-medium text-line-strong">{step.number}</span>
              </div>
              <h3 className="mt-6 font-display text-[1.45rem] font-medium leading-snug text-ink">{step.title}</h3>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Coverage + features */}
      <section id="coverage" className="relative z-10 mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="overflow-hidden rounded-[2rem] border border-line bg-cream">
          <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Made for South Africa</p>
              <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-ink">
                Every province. Every kind of place.
              </h2>
              <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
                Search by province, municipality, city, town or suburb, or draw a radius on the map. RentLens knows the
                difference between a metro, a local municipality and a township — and it never assumes Johannesburg is
                the only market that matters.
              </p>
              <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { value: "9", label: "Provinces" },
                  { value: "230+", label: "Municipalities" },
                  { value: "1 000+", label: "Cities & towns" },
                  { value: "1 200+", label: "Suburbs" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-line bg-surface px-4 py-3.5">
                    <p className="font-display text-2xl font-semibold text-forest">{stat.value}</p>
                    <p className="mt-0.5 text-xs font-medium text-muted">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-soft text-amber-ink">
                    <feature.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-ink">{feature.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{feature.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <section id="roadmap" className="relative z-10 mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">The road ahead</p>
            <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
              One workspace for the whole rental journey.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            RentLens is being built in phases against a modular architecture. Here&apos;s what&apos;s live today and
            what comes next.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-4">
          {ROADMAP.map((item) => (
            <article
              key={item.phase}
              className={
                item.state === "live"
                  ? "relative overflow-hidden rounded-3xl border border-forest/15 bg-forest p-6 text-cream shadow-lift"
                  : "rounded-3xl border border-line bg-surface p-6 shadow-card"
              }
            >
              {item.state === "live" ? (
                <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.14]" />
              ) : null}
              <div className="relative flex items-center justify-between">
                <span
                  className={
                    item.state === "live"
                      ? "text-[11px] font-bold uppercase tracking-[0.18em] text-ochre"
                      : "text-[11px] font-bold uppercase tracking-[0.18em] text-moss"
                  }
                >
                  {item.phase}
                </span>
                <span
                  className={
                    item.state === "live"
                      ? "rounded-full bg-ochre/20 px-2.5 py-1 text-[10px] font-bold text-ochre"
                      : item.state === "next"
                        ? "rounded-full bg-sage px-2.5 py-1 text-[10px] font-bold text-forest"
                        : "rounded-full bg-forest/[0.05] px-2.5 py-1 text-[10px] font-bold text-muted"
                  }
                >
                  {item.state === "live" ? "Live now" : item.state === "next" ? "Up next" : "Planned"}
                </span>
              </div>
              <h3
                className={
                  item.state === "live"
                    ? "relative mt-4 font-display text-xl font-medium text-cream"
                    : "mt-4 font-display text-xl font-medium text-ink"
                }
              >
                {item.title}
              </h3>
              <p
                className={
                  item.state === "live"
                    ? "relative mt-2 text-sm leading-relaxed text-sage/80"
                    : "mt-2 text-sm leading-relaxed text-muted"
                }
              >
                {item.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-forest px-8 py-12 text-cream sm:px-14 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.15]" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-ochre/25 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-ochre">
                Your search, clearly defined
              </p>
              <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-cream sm:text-5xl">
                Tell us what home looks like.
                <br />
                We&apos;ll keep sight of it.
              </h2>
              <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-sage/80">
                Create a free account, describe your brief in your own words, and confirm a structured search profile in
                under two minutes.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-ochre px-7 text-[15px] font-semibold text-pine shadow-[0_16px_32px_-16px_rgba(224,161,60,0.9)] transition hover:bg-[#d5932e] active:scale-[0.98]"
              >
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-13 items-center justify-center gap-2 rounded-full border border-cream/25 bg-pine/40 px-6 text-[15px] font-semibold text-cream transition hover:bg-pine/70 active:scale-[0.98]"
              >
                <Search className="h-4 w-4" />
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-line bg-cream/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <Logo />
          <p className="text-xs leading-relaxed text-muted">
            Tenant-side rental intelligence for South Africa. Phase 1 · Search profiles &amp; preferences.
          </p>
          <div className="flex items-center gap-5 text-xs font-semibold text-ink-soft">
            <Link href="/login" className="transition hover:text-forest">
              Sign in
            </Link>
            <Link href="/register" className="transition hover:text-forest">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
