import Link from "next/link";
import { Bath, BedDouble, Car, MapPin, Ruler } from "lucide-react";
import type { PortalListing } from "@rentlens/mock-data";
import { PROPERTY_TYPE_LABELS, formatListingPlace, formatRand } from "@/lib/format";

export function ListingCard({ listing }: { listing: PortalListing }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <Link
        href={`/listing/${listing.id}`}
        className="relative block aspect-[16/10] overflow-hidden bg-brand-light"
        aria-label={`View ${listing.title}`}
      >
        <img
          src={listing.images[0]}
          alt={listing.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded bg-white/95 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand shadow-sm">
          To Rent
        </span>
        {listing.featured ? (
          <span className="absolute right-3 top-3 rounded bg-accent px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
            Featured
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xl font-extrabold leading-none text-brand">
          {formatRand(listing.priceZar)} <span className="text-xs font-semibold text-muted">per month</span>
        </p>
        <Link href={`/listing/${listing.id}`} className="mt-2 block">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-ink transition group-hover:text-brand">
            {listing.title}
          </h3>
        </Link>
        <p className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-muted">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          <span>{formatListingPlace(listing.address)}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[13px] font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1.5" title="Bedrooms">
            <BedDouble className="h-4 w-4 text-brand-mid" /> {listing.bedrooms}
          </span>
          <span className="inline-flex items-center gap-1.5" title="Bathrooms">
            <Bath className="h-4 w-4 text-brand-mid" /> {listing.bathrooms}
          </span>
          <span className="inline-flex items-center gap-1.5" title="Parking spaces">
            <Car className="h-4 w-4 text-brand-mid" /> {listing.parkingSpaces}
          </span>
          {listing.sizeSqm ? (
            <span className="inline-flex items-center gap-1.5" title="Size">
              <Ruler className="h-4 w-4 text-brand-mid" /> {listing.sizeSqm} m²
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate font-semibold">{listing.agent.agency}</span>
          <span className="shrink-0 rounded bg-brand-tint px-2 py-1 text-[11px] font-bold text-brand">
            {PROPERTY_TYPE_LABELS[listing.propertyType] ?? listing.propertyType}
          </span>
        </div>
      </div>
    </article>
  );
}
