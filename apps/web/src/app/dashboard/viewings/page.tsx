"use client";

import { CalendarCheck2, CalendarDays, Clock, MapPinned } from "lucide-react";
import { PhaseEmpty } from "@/components/dashboard/phase-empty";
import { useProfiles } from "@/lib/use-profiles";

export default function ViewingsPage() {
  const { profiles } = useProfiles();
  const hasProfile = Boolean(profiles && profiles.length > 0);
  const firstProfile = profiles?.[0];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Viewings</p>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
          Viewings that fit your life
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
          Proposed slots, confirmed bookings, travel buffers and calendar events will be managed here — clearly
          separating what&apos;s been suggested from what&apos;s actually booked.
        </p>
      </header>

      <PhaseEmpty
        phase="Arrives in Phase 7"
        icon={CalendarDays}
        title="No viewings arranged yet"
        description={
          hasProfile
            ? "Once agent replies start coming in, RentLens will extract proposed viewing slots, check them against your Google Calendar free/busy and travel buffers, and suggest compatible times. Events are only created after agreement and your approval."
            : "Viewings follow from shortlisted properties and agent replies. Save a search profile to get the pipeline started."
        }
        steps={[
          { title: "Extract proposed slots", body: "Agent replies become candidate times — never shown as confirmed." },
          { title: "Check your calendar", body: "Free/busy and travel buffers find slots that actually work." },
          { title: "Confirm & add to calendar", body: "Only after agreement and your approval — with no duplicates." },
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
            icon: CalendarCheck2,
            title: "Proposed vs confirmed",
            body: "A suggested time is never presented as a booking.",
          },
          {
            icon: Clock,
            title: "Travel buffers respected",
            body: "Back-to-back viewings across suburbs won't be suggested without time to travel.",
          },
          {
            icon: MapPinned,
            title: "Group nearby properties",
            body: "Later phases can optimise viewing routes across your shortlist.",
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
