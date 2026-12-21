import { ArrowUpRight, Bath, BedDouble, Car, ExternalLink, Film, Home, MapPin, Ruler } from "lucide-react";
import { PROPERTY_TYPES, amenityLabel, formatDateTime, formatRelativeTime, formatZar } from "@rentlens/shared";
import type { CollectedListing } from "@/lib/api";
import { cn } from "@/lib/cn";

const SOURCE_STYLES: Record<string, { label: string; chipClass: string }> = {
  property_portal: { label: "Rental Property (mock)", chipClass: "bg-[#0d3b66] text-white" },
  video_content_app: { label: "RentTok (mock)", chipClass: "bg-black text-white" },
};

const FURNISHING_LABELS: Record<string, string> = {
  furnished: "Furnished",
  semi_furnished: "Semi-furnished",
  unfurnished: "Unfurnished",
};

function amenityText(code: string): string {
  if (code.startsWith("custom:")) {
    const raw = code.slice("custom:".length).replace(/_/g, " ");
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return amenityLabel(code);
}

function propertyTypeLabel(code: string): string {
  return PROPERTY_TYPES.find((type) => type.code === code)?.label ?? code;
}

function placeText(listing: CollectedListing): string {
  const { suburb, city, province } = listing.location;
  const parts = [suburb, city].filter((part): part is string => Boolean(part));
  const unique = parts.filter(
    (part, index) => parts.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === index,
  );
  return [...unique, province].filter(Boolean).join(", ") || "Location not specified";
}

export function ListingResultCard({ listing }: { listing: CollectedListing }) {
  const source = SOURCE_STYLES[listing.source] ?? { label: listing.source, chipClass: "bg-forest text-cream" };
  const cover = listing.images[0];
  const agentLine =
    listing.source === "video_content_app"
      ? `${listing.agent.name} · video creator`
      : `${listing.agent.name}${listing.agent.agency ? ` · ${listing.agent.agency}` : ""}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative aspect-[16/10] overflow-hidden bg-mist">
        {cover ? (
          // Listing photos are served by the external mock platforms; plain <img> avoids remote-pattern config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.url}
            alt={cover.alt ?? listing.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-sage to-mist text-forest">
            <Home className="h-10 w-10 opacity-60" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-card",
              source.chipClass,
            )}
          >
            {listing.source === "video_content_app" ? (
              <span className="h-1.5 w-1.5 rounded-full bg-[#25f4ee]" />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-ochre" />
            )}
            {source.label}
          </span>
          {listing.videoUrl ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
              <Film className="h-3 w-3 text-[#25f4ee]" /> Video tour
            </span>
          ) : null}
        </div>
        <span className="absolute bottom-3 left-3 rounded-full bg-surface/95 px-3.5 py-1.5 font-display text-xl font-semibold text-ink shadow-card">
          {formatZar(listing.priceZar)}
          <span className="ml-1 font-sans text-[11px] font-semibold text-muted">/ month</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[1.35rem] font-medium leading-snug text-ink">{listing.title}</h3>
          <span className="mt-0.5 shrink-0 rounded-full bg-forest/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">
            {propertyTypeLabel(listing.propertyType)}
          </span>
        </div>

        <p className="mt-2 flex items-start gap-1.5 text-[13px] font-medium leading-snug text-muted">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
          <span>
            {placeText(listing)}
            {listing.location.resolution !== "exact" ? (
              <span className="ml-1.5 rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-ink">
                Approx. location
              </span>
            ) : null}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="h-4 w-4 text-moss" /> {listing.bedrooms ?? "—"} bed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath className="h-4 w-4 text-moss" /> {listing.bathrooms ?? "—"} bath
          </span>
          {listing.sizeSqm != null ? (
            <span className="inline-flex items-center gap-1.5">
              <Ruler className="h-4 w-4 text-moss" /> {listing.sizeSqm} m²
            </span>
          ) : null}
          {listing.parkingSpaces != null ? (
            <span className="inline-flex items-center gap-1.5">
              <Car className="h-4 w-4 text-moss" /> {listing.parkingSpaces} parking
            </span>
          ) : null}
        </div>

        {listing.amenities.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {listing.amenities.slice(0, 4).map((code) => (
              <span key={code} className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-forest">
                {amenityText(code)}
              </span>
            ))}
            {listing.amenities.length > 4 ? (
              <span className="rounded-full bg-forest/[0.05] px-2.5 py-1 text-[11px] font-semibold text-muted">
                +{listing.amenities.length - 4} more
              </span>
            ) : null}
          </div>
        ) : null}

        {listing.furnishing || listing.availableFrom ? (
          <p className="mt-2.5 text-[12px] font-medium text-muted">
            {listing.furnishing ? (FURNISHING_LABELS[listing.furnishing] ?? listing.furnishing) : null}
            {listing.furnishing && listing.availableFrom ? " · " : ""}
            {listing.availableFrom ? `Available ${listing.availableFrom}` : ""}
          </p>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
          <span className="truncate font-medium">{agentLine}</span>
          <span className="shrink-0" title={formatDateTime(listing.lastCheckedAt)}>
            Checked {formatRelativeTime(listing.lastCheckedAt)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={listing.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-4 text-xs font-semibold text-cream transition hover:bg-pine active:scale-[0.98]"
          >
            {listing.videoUrl ? "Watch tour" : "View listing"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {listing.videoUrl ? (
            <a
              href={listing.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-xs font-semibold text-ink transition hover:border-moss/40 hover:bg-cream active:scale-[0.98]"
            >
              Open video <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <span
            className="ml-auto text-[11px] text-muted"
            title={`First seen ${formatDateTime(listing.firstSeenAt)} · Last seen ${formatDateTime(listing.lastSeenAt)}`}
          >
            First seen {formatRelativeTime(listing.firstSeenAt)}
          </span>
        </div>
      </div>
    </article>
  );
}
