"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Compass,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { ProfileCard } from "@/components/profile/profile-card";
import { useAuth } from "@/lib/auth-context";
import { useProfiles } from "@/lib/use-profiles";
import { useQueryParam } from "@/lib/use-query-param";
import { cn } from "@/lib/cn";

const PIPELINE = [
  { label: "Discovered", icon: Search },
  { label: "Shortlisted", icon: Bookmark },
  { label: "Enquired", icon: MessageSquare },
  { label: "Viewing arranged", icon: CalendarDays },
  { label: "Viewed", icon: CheckCircle2 },
  { label: "Decision made", icon: ClipboardList },
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function ProfileSkeleton() {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {[0, 1].map((i) => (
        <div key={i} className="h-72 animate-pulse rounded-3xl border border-line bg-surface/70" />
      ))}
    </div>
  );
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { profiles, loading } = useProfiles();
  const createdId = useQueryParam("created");
  const welcomeParam = useQueryParam("welcome");
  const [showWelcome, setShowWelcome] = useState(true);

  const firstName = user?.name.trim().split(/\s+/)[0] ?? "there";
  const hasProfiles = Boolean(profiles && profiles.length > 0);
  const createdProfile = profiles?.find((p) => p.id === createdId);

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Overview</p>
          <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.75rem]">
            {greeting()}, {firstName}.
          </h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
            {hasProfiles
              ? "Your rental search command centre. Review your criteria, refine a profile, or start a new search."
              : "Let's turn your rental brief into clear, persistent search criteria — in your own words or with the form."}
          </p>
        </div>
        {hasProfiles ? (
          <Link
            href="/dashboard/profiles/new"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-cream shadow-[0_10px_24px_-14px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 text-ochre" /> New search profile
          </Link>
        ) : null}
      </header>

      {/* Banners */}
      {welcomeParam === "1" && showWelcome ? (
        <div className="flex items-start gap-3 rounded-2xl border border-moss/25 bg-mist px-4 py-3.5">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ochre" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-forest">Welcome to RentLens, {firstName}!</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">
              Start by describing what you&apos;re looking for in plain language. We&apos;ll turn it into a structured
              profile you can confirm and edit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWelcome(false)}
            className="rounded-full p-1.5 text-muted transition hover:bg-forest/5 hover:text-ink"
            aria-label="Dismiss welcome message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {createdId ? (
        <div className="flex items-start gap-3 rounded-2xl border border-moss/25 bg-mist px-4 py-3.5" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-moss" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-forest">
              {createdProfile ? `“${createdProfile.name}” is saved.` : "Search profile saved."}
            </p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">
              Your mandatory criteria are locked in as mandatory. Listing discovery arrives in Phase 2 — until then you
              can review and refine your criteria.
            </p>
          </div>
          {createdProfile ? (
            <Link
              href={`/dashboard/search?profile=${createdProfile.id}`}
              className="hidden shrink-0 items-center gap-1.5 text-[13px] font-semibold text-forest underline decoration-ochre/60 decoration-2 underline-offset-4 sm:inline-flex"
            >
              View criteria <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Body */}
      {loading ? (
        <ProfileSkeleton />
      ) : hasProfiles ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: "Active profiles",
                value: profiles!.length,
                icon: Compass,
                tone: "sage",
                hint: "Saved search profiles",
              },
              {
                label: "Shortlisted",
                value: 0,
                icon: Bookmark,
                tone: "amber",
                hint: "Arrives with listing discovery (Phase 2)",
              },
              {
                label: "Enquiries",
                value: 0,
                icon: MessageSquare,
                tone: "mist",
                hint: "Agent enquiries arrive in Phase 6",
              },
              {
                label: "Viewings",
                value: 0,
                icon: CalendarDays,
                tone: "mist",
                hint: "Viewing coordination arrives in Phase 7",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-line bg-surface p-4 shadow-card"
                title={stat.hint}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{stat.label}</p>
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-xl",
                      stat.tone === "sage" && "bg-sage text-forest",
                      stat.tone === "amber" && "bg-amber-soft text-amber-ink",
                      stat.tone === "mist" && "bg-mist text-moss",
                    )}
                  >
                    <stat.icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 font-display text-3xl font-semibold text-ink">{stat.value}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">{stat.hint}</p>
              </div>
            ))}
          </div>

          {/* Profiles */}
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.7rem] font-medium text-ink">Your search profiles</h2>
                <p className="mt-0.5 text-sm text-muted">
                  Edit any profile at any time — changes apply to future searches.
                </p>
              </div>
            </div>
            <div className="grid gap-5 xl:grid-cols-2">
              {profiles!.map((profile) => (
                <ProfileCard key={profile.id} profile={profile} highlight={profile.id === createdId} />
              ))}
            </div>
          </section>

          {/* Pipeline */}
          <section className="rounded-3xl border border-line bg-cream/70 p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-[1.5rem] font-medium text-ink">Your rental pipeline</h2>
                <p className="mt-1 text-sm text-muted">
                  Every property you discover will move through these stages. Listing discovery begins in Phase 2.
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted">
                <Lock className="h-3 w-3" /> Phase 2 — Up next
              </span>
            </div>
            <ol className="mt-6 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {PIPELINE.map((stage, index) => (
                <li
                  key={stage.label}
                  className="relative flex items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface/60 px-3.5 py-3 lg:flex-col lg:items-start lg:gap-2"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-mist text-moss">
                    <stage.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold leading-tight text-ink-soft">{stage.label}</p>
                    <p className="text-[11px] text-muted">{index === 0 ? "0 properties" : "—"}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </>
      ) : (
        <>
          {/* Empty state */}
          <section className="relative overflow-hidden rounded-[2rem] border border-line bg-surface shadow-card">
            <div className="pointer-events-none absolute inset-0 bg-grid-soft opacity-60" />
            <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-moss/20 bg-mist px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest">
                  <Sparkles className="h-3.5 w-3.5 text-ochre" /> Start here
                </span>
                <h2 className="mt-4 font-display text-4xl font-medium leading-[1.05] text-ink text-balance">
                  What does your next home look like?
                </h2>
                <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
                  Tell us in your own words — like you would to a friend — and RentLens will turn it into a structured
                  search profile. You&apos;ll review every criterion before anything is saved.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/dashboard/profiles/new"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-cream shadow-[0_12px_26px_-14px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98]"
                  >
                    <Wand2 className="h-4 w-4 text-ochre" /> Describe it in your own words
                  </Link>
                  <Link
                    href="/dashboard/profiles/new?mode=form"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-sm font-semibold text-ink transition hover:border-moss/40 hover:bg-cream active:scale-[0.98]"
                  >
                    <ClipboardList className="h-4 w-4 text-moss" /> Build with the form
                  </Link>
                </div>

                <ul className="mt-7 space-y-2 text-[13px] text-ink-soft">
                  {[
                    "Natural-language brief parsed by AI into a validated profile",
                    "Mandatory criteria and dealbreakers are never silently relaxed",
                    "Provinces, municipalities, towns, suburbs or a radius on the map",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Sample brief visual */}
              <div className="relative">
                <div className="rounded-3xl border border-line bg-cream p-5 shadow-card">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-moss">
                    <MessageSquare className="h-3.5 w-3.5" /> Try something like
                  </p>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
                    &ldquo;Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per
                    month. It must have a balcony or private garden and good security. Avoid complexes with recurring
                    maintenance or water-supply complaints.&rdquo;
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-semibold text-cream">
                      2 beds
                    </span>
                    <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-semibold text-cream">
                      ≤ R11 000
                    </span>
                    <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-semibold text-cream">
                      10 km of Midrand
                    </span>
                    <span className="rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-semibold text-amber-ink">
                      Must: balcony or garden
                    </span>
                    <span className="rounded-full bg-clay-soft px-2.5 py-1 text-[11px] font-semibold text-clay">
                      Avoid: maintenance complaints
                    </span>
                  </div>
                </div>
                <div className="absolute -bottom-4 -right-2 hidden rotate-2 items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink shadow-pop sm:flex">
                  <Sparkles className="h-4 w-4 text-ochre" /> Converted to a structured profile
                </div>
              </div>
            </div>
          </section>

          {/* Pipeline teaser */}
          <section className="rounded-3xl border border-line bg-cream/70 p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-[1.5rem] font-medium text-ink">One dashboard for the whole journey</h2>
                <p className="mt-1 text-sm text-muted">
                  Search results, shortlist, enquiries and viewings live in the sidebar. They fill up as later phases
                  ship.
                </p>
              </div>
            </div>
            <ol className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {PIPELINE.map((stage) => (
                <li
                  key={stage.label}
                  className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface/60 px-3.5 py-3 lg:flex-col lg:items-start lg:gap-2"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-mist text-moss">
                    <stage.icon className="h-4 w-4" />
                  </span>
                  <p className="text-[13px] font-semibold leading-tight text-ink-soft">{stage.label}</p>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
