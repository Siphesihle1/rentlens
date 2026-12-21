"use client";

import { CheckCircle2, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";
import { PhaseEmpty } from "@/components/dashboard/phase-empty";
import { useProfiles } from "@/lib/use-profiles";

export default function EnquiriesPage() {
  const { profiles } = useProfiles();
  const hasProfile = Boolean(profiles && profiles.length > 0);
  const firstProfile = profiles?.[0];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Enquiries</p>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
          Conversations with agents, in one place
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
          Drafted enquiries, agent replies and availability confirmations will live here — with a full history for every
          property and nothing sent without your approval.
        </p>
      </header>

      <PhaseEmpty
        phase="Arrives in Phase 6"
        icon={MessageSquare}
        title="No enquiries yet"
        description={
          hasProfile
            ? "When availability tracking and agent communication ship, RentLens will draft a personalised enquiry for any property you shortlist — covering availability, move-in date, missing costs and property-specific concerns — and wait for your approval before anything is sent."
            : "Enquiries are generated from shortlisted properties. Create a search profile first so RentLens knows what to ask about."
        }
        steps={[
          {
            title: "Draft the right questions",
            body: "Availability, move-in date, missing costs and concerns from due diligence.",
          },
          { title: "You approve before sending", body: "Nothing goes to an agent without your explicit go-ahead." },
          {
            title: "Track replies & availability",
            body: "Confirmed, unavailable, possibly stale or unknown — never inferred from silence.",
          },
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
            title: "Approval first",
            body: "Enquiries and follow-ups are prepared for review — you stay in control.",
          },
          {
            icon: Sparkles,
            title: "Personalised, not generic",
            body: "Every message references the property's missing facts and your dealbreakers.",
          },
          {
            icon: CheckCircle2,
            title: "Availability stays separate",
            body: "Communication state and availability state are tracked independently.",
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
