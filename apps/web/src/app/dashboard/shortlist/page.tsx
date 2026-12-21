"use client";

import { Bookmark, ShieldCheck, Sparkles } from "lucide-react";
import { PhaseEmpty } from "@/components/dashboard/phase-empty";
import { useProfiles } from "@/lib/use-profiles";

export default function ShortlistPage() {
  const { profiles } = useProfiles();
  const hasProfile = Boolean(profiles && profiles.length > 0);
  const firstProfile = profiles?.[0];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Shortlist</p>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
          Properties worth a closer look
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
          Shortlisted properties will appear here with their total monthly cost, requirement match, availability
          confidence and due-diligence findings side by side.
        </p>
      </header>

      <PhaseEmpty
        phase="Arrives with Phase 2–5"
        icon={Bookmark}
        title="Your shortlist is empty — for now"
        description={
          hasProfile
            ? "Once listing discovery and ranking are in, you'll shortlist properties from your search results. Each card will show the full cost picture, what matches, what's unknown and what to ask the agent."
            : "Shortlists are built from matched search results. Start by saving a search profile so RentLens knows what to look for."
        }
        steps={[
          { title: "Shortlist a match", body: "Save properties from your results with one tap." },
          { title: "Compare side by side", body: "Total cost, requirement match, availability and review signals." },
          { title: "Move through the pipeline", body: "Shortlisted → Enquired → Viewing arranged → Decision made." },
        ]}
        primary={
          hasProfile && firstProfile
            ? { href: `/dashboard/search?profile=${firstProfile.id}`, label: "View your criteria" }
            : { href: "/dashboard/profiles/new", label: "Create a search profile" }
        }
        secondary={
          hasProfile
            ? { href: "/dashboard/profiles/new", label: "Add another profile" }
            : { href: "/dashboard/profiles/new?mode=form", label: "Use the form instead" }
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "Mandatory match shown explicitly",
            body: "Every criterion is marked match, mismatch or unknown — never guessed.",
          },
          {
            icon: Sparkles,
            title: "Explained, not just scored",
            body: "See why a property ranks where it does and which questions remain open.",
          },
          {
            icon: Bookmark,
            title: "Source links preserved",
            body: "Every advertisement keeps its original platform link and agent details.",
          },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <item.icon className="h-5 w-5 text-moss" />
            <p className="mt-3 text-sm font-semibold text-ink">{item.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
