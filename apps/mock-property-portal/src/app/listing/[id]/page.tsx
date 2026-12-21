import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarDays,
  Car,
  Check,
  ChevronRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Ruler,
  ShieldCheck,
  Sofa,
} from "lucide-react";
import { getPortalListing } from "@rentlens/mock-data";
import { EnquiryForm } from "@/components/enquiry-form";
import {
  FURNISHING_LABELS,
  PROPERTY_TYPE_LABELS,
  formatDate,
  formatListingPlace,
  formatRand,
  provinceName,
} from "@/lib/format";

interface ListingPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ListingPageProps) {
  const { id } = await params;
  const listing = getPortalListing(id);
  return { title: listing ? listing.title : "Listing not found" };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { id } = await params;
  const listing = getPortalListing(id);
  if (!listing) notFound();

  const address = listing.address;
  const place = formatListingPlace(address);
  const initials = listing.agent.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const whatsappNumber = (listing.agent.whatsapp ?? listing.agent.phone).replace(/[^\d]/g, "");

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-muted" aria-label="Breadcrumb">
        <Link href="/" className="transition hover:text-brand">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/search" className="transition hover:text-brand">
          Rent
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/search?province=${address.provinceCode}`} className="transition hover:text-brand">
          {provinceName(address.provinceCode)}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-ink-soft">{address.city}</span>
      </nav>

      <div className="mt-4 rounded-xl border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-accent px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                To Rent
              </span>
              <span className="rounded bg-brand-tint px-2 py-1 text-[11px] font-bold text-brand">
                {PROPERTY_TYPE_LABELS[listing.propertyType] ?? listing.propertyType}
              </span>
              <span className="text-xs font-semibold text-muted">Ref {listing.id}</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-muted">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                {address.streetAddress ? `${address.streetAddress}, ` : ""}
                {place}
              </span>
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-3xl font-extrabold leading-none text-brand sm:text-4xl">
              {formatRand(listing.priceZar)}
            </p>
            <p className="mt-1 text-xs font-semibold text-muted">per month</p>
            <p className="mt-2 text-[13px] font-semibold text-ink-soft">
              Deposit {listing.depositZar != null ? formatRand(listing.depositZar) : "not specified"}
              {listing.adminFeeZar ? ` · Admin fee ${formatRand(listing.adminFeeZar)}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm font-semibold text-ink-soft sm:grid-cols-3 lg:grid-cols-6">
          <span className="inline-flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-brand-mid" /> {listing.bedrooms} Bedrooms
          </span>
          <span className="inline-flex items-center gap-2">
            <Bath className="h-4 w-4 text-brand-mid" /> {listing.bathrooms} Bathrooms
          </span>
          <span className="inline-flex items-center gap-2">
            <Car className="h-4 w-4 text-brand-mid" /> {listing.parkingSpaces} Parking
          </span>
          <span className="inline-flex items-center gap-2">
            <Ruler className="h-4 w-4 text-brand-mid" /> {listing.sizeSqm ? `${listing.sizeSqm} m²` : "Size n/a"}
          </span>
          <span className="inline-flex items-center gap-2">
            <Sofa className="h-4 w-4 text-brand-mid" /> {FURNISHING_LABELS[listing.furnishing] ?? listing.furnishing}
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-brand-mid" /> Available {formatDate(listing.availableFrom)}
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-line bg-white p-2 shadow-card">
            <div className="overflow-hidden rounded-lg bg-brand-light">
              <img
                src={listing.images[0]}
                alt={`${listing.title} — main photo`}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {listing.images.slice(1, 3).map((image, index) => (
                <div key={image} className="overflow-hidden rounded-lg bg-brand-light">
                  <img
                    src={image}
                    alt={`${listing.title} — photo ${index + 2}`}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>

          <section className="rounded-xl border border-line bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-extrabold text-brand">About this property</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{listing.description}</p>
          </section>

          <section className="rounded-xl border border-line bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-extrabold text-brand">Features &amp; amenities</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {listing.amenities.map((amenity) => (
                <li key={amenity} className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {amenity}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-line bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-lg font-extrabold text-brand">Property details</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Property type", PROPERTY_TYPE_LABELS[listing.propertyType] ?? listing.propertyType],
                ["Bedrooms", String(listing.bedrooms)],
                ["Bathrooms", String(listing.bathrooms)],
                ["Parking spaces", String(listing.parkingSpaces)],
                ["Size", listing.sizeSqm ? `${listing.sizeSqm} m²` : "Not specified"],
                ["Furnishing", FURNISHING_LABELS[listing.furnishing] ?? listing.furnishing],
                ["Available from", formatDate(listing.availableFrom)],
                ["Deposit", listing.depositZar != null ? formatRand(listing.depositZar) : "Not specified"],
                ["Admin fee", listing.adminFeeZar != null ? formatRand(listing.adminFeeZar) : "Not specified"],
                ["Listing reference", listing.id],
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-bold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-muted">
              Listed {formatDate(listing.listedAt)} · Updated {formatDate(listing.updatedAt)} · Mock listing for
              RentLens ingestion testing.
            </p>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-xl border border-line bg-white p-5 shadow-card">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-sm font-extrabold text-white">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-ink">{listing.agent.name}</p>
                <p className="truncate text-xs font-semibold text-muted">{listing.agent.agency}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm font-semibold">
              <a
                href={`tel:${listing.agent.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-2.5 rounded-md border border-line px-3 py-2.5 text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                <Phone className="h-4 w-4 text-brand-mid" /> {listing.agent.phone}
              </a>
              <a
                href={`mailto:${listing.agent.email}`}
                className="flex items-center gap-2.5 rounded-md border border-line px-3 py-2.5 text-ink-soft transition hover:border-brand/30 hover:text-brand"
              >
                <Mail className="h-4 w-4 text-brand-mid" /> {listing.agent.email}
              </a>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 rounded-md bg-[#25D366]/10 px-3 py-2.5 text-[#128C4A] transition hover:bg-[#25D366]/20"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp {listing.agent.whatsapp ?? listing.agent.phone}
              </a>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-white p-5 shadow-card">
            <h2 className="text-base font-extrabold text-brand">Enquire about this property</h2>
            <p className="mt-1 mb-4 text-xs leading-relaxed text-muted">
              Contact {listing.agent.name.split(" ")[0]} at {listing.agent.agency} about this rental.
            </p>
            <EnquiryForm listingTitle={listing.title} agentName={listing.agent.name} />
          </section>

          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-brand-tint p-4 text-xs leading-relaxed text-ink-soft">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <p>
              <span className="font-bold text-brand">Mock listing.</span> This property, agency and contact details are
              fictional and exist so RentLens can test listing ingestion and provenance.
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-8">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand transition hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" /> Back to rental search
        </Link>
      </div>
    </div>
  );
}
