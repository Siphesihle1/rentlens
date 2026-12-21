import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Lock, MapPin, Pencil, Sparkles, Wallet } from "lucide-react";
import {
  formatBathrooms,
  formatBedrooms,
  formatMoveInDate,
  formatRelativeTime,
  formatZar,
  type SearchProfile,
} from "@rentlens/shared";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export function ProfileCard({ profile, highlight = false }: { profile: SearchProfile; highlight?: boolean }) {
  const mandatoryCount = profile.requiredAmenities.length + profile.dealbreakers.length;
  const firstAreas = profile.areas.slice(0, 3);
  const extraAreas = profile.areas.length - firstAreas.length;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border bg-surface p-6 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift",
        highlight ? "border-moss/50 ring-2 ring-moss/15" : "border-line",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sage">Active search</Badge>
            {highlight ? <Badge tone="amber">Just saved</Badge> : null}
          </div>
          <h3 className="mt-3 font-display text-[1.55rem] font-medium leading-tight text-ink">{profile.name}</h3>
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage text-forest transition group-hover:bg-forest group-hover:text-cream">
          <MapPin className="h-5 w-5" />
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {firstAreas.map((area, index) => (
          <span
            key={`${area.label}-${index}`}
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-cream/70 px-2.5 py-1 text-xs font-semibold text-ink-soft"
          >
            <MapPin className="h-3 w-3 shrink-0 text-moss" />
            <span className="truncate">{area.label}</span>
          </span>
        ))}
        {extraAreas > 0 ? (
          <span className="rounded-full bg-forest/[0.06] px-2.5 py-1 text-xs font-semibold text-muted">
            +{extraAreas} more
          </span>
        ) : null}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
        <div>
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            <Wallet className="h-3 w-3" /> Budget
          </dt>
          <dd className="mt-1 text-sm font-bold text-ink">
            {formatZar(profile.budgetMaxZar)}
            <span className="font-medium text-muted">/m</span>
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Bedrooms</dt>
          <dd className="mt-1 text-sm font-bold text-ink">
            {formatBedrooms(profile.bedroomsMin, profile.bedroomsMax).replace(" bedrooms", "").replace(" bedroom", "")}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Bathrooms</dt>
          <dd className="mt-1 text-sm font-bold text-ink">
            {formatBathrooms(profile.bathroomsMin, profile.bathroomsMax)
              .replace(" bathrooms", "")
              .replace(" bathroom", "")}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            <CalendarDays className="h-3 w-3" /> Move-in
          </dt>
          <dd className="mt-1 text-sm font-bold text-ink">{formatMoveInDate(profile.moveInDate)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-2.5 py-1 font-semibold text-cream">
          <Lock className="h-3 w-3 text-ochre" /> {mandatoryCount} mandatory
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-2.5 py-1 font-semibold text-amber-ink">
          <Sparkles className="h-3 w-3" /> {profile.preferredAmenities.length} preference
          {profile.preferredAmenities.length === 1 ? "" : "s"}
        </span>
        <span className="ml-auto text-[11px] font-medium text-muted">
          Updated {formatRelativeTime(profile.updatedAt)}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Link
          href={`/dashboard/search?profile=${profile.id}`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-forest px-4 text-[13px] font-semibold text-cream transition hover:bg-pine active:scale-[0.98]"
        >
          Open search results
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href={`/dashboard/profiles/${profile.id}`}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream active:scale-[0.98]"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit profile
        </Link>
        <Link
          href={`/dashboard/profiles/${profile.id}`}
          className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-muted transition hover:text-forest"
        >
          Details <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
