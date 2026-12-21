import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";
import { PORTAL_LISTINGS } from "@rentlens/mock-data";
import { HeroSearchForm } from "@/components/search-form";
import { ListingCard } from "@/components/listing-card";
import { PROVINCE_OPTIONS, provinceName } from "@/lib/format";

const FEATURES = [
  {
    icon: Search,
    title: "Rentals across all nine provinces",
    body: "From metro apartments in Johannesburg and Cape Town to townhouses and family homes in smaller towns — browse a nationwide mock inventory.",
  },
  {
    icon: ShieldCheck,
    title: "Listed by trusted agencies",
    body: "Every listing is published by a fictional agency with clear contact details, deposit and admin fee information where available.",
  },
  {
    icon: Sparkles,
    title: "Clear, comparable listings",
    body: "Price, bedrooms, bathrooms, parking, size and amenities are presented consistently so you can compare rentals at a glance.",
  },
];

export default function HomePage() {
  const featured = PORTAL_LISTINGS.filter((listing) => listing.featured);
  const provinceCounts = new Map<string, number>();
  for (const listing of PORTAL_LISTINGS) {
    provinceCounts.set(listing.address.provinceCode, (provinceCounts.get(listing.address.provinceCode) ?? 0) + 1);
  }
  const agencyCount = new Set(PORTAL_LISTINGS.map((listing) => listing.agent.agency)).size;

  return (
    <>
      <section className="relative overflow-hidden bg-brand text-white">
        <div className="pointer-events-none absolute inset-0 bg-hero-grid opacity-70" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-brand-mid/50 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 sm:pt-16 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/85">
              <Building2 className="h-3.5 w-3.5 text-accent" /> South African rental listings · Mock portal
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              Find your next home to rent
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/75 sm:text-base">
              Search rental apartments, townhouses and houses across South Africa. This mock rentals-only portal was
              built for the RentLens buildathon and exposes a JSON API for listing ingestion.
            </p>
          </div>
          <div className="mt-8 max-w-5xl">
            <HeroSearchForm />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px] font-semibold text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-accent" /> {PORTAL_LISTINGS.length} rental listings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="h-4 w-4 text-accent" /> {agencyCount} agencies
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-accent" /> All 9 provinces covered
            </span>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-t-xl bg-bg px-1 pb-1">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-brand">Featured rental listings</h2>
            <p className="mt-1 text-sm text-muted">Hand-picked apartments and homes from across the country.</p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand transition hover:text-accent"
          >
            View all rentals <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-brand">Browse rentals by province</h2>
            <p className="mt-1 text-sm text-muted">Nationwide coverage across all nine South African provinces.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROVINCE_OPTIONS.map((province) => {
            const count = provinceCounts.get(province.code) ?? 0;
            return (
              <Link
                key={province.code}
                href={`/search?province=${province.code}`}
                className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-3.5 shadow-card transition hover:border-brand/30 hover:shadow-lift"
              >
                <span className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-md bg-brand-tint text-brand transition group-hover:bg-brand group-hover:text-white">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink">{provinceName(province.code)}</span>
                    <span className="block text-xs text-muted">
                      {count} rental listing{count === 1 ? "" : "s"}
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-accent">
              Why Rental Property (mock)
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand">
              A realistic listing source for RentLens
            </h2>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="rounded-xl border border-line bg-brand-tint/60 p-5">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-brand shadow-card">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{feature.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-tint px-4 py-3 text-[13px] text-ink-soft">
            <p>
              <span className="font-bold text-brand">Developers:</span> consume this inventory from{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-brand">/api/listings</code> and{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-brand">/api/coverage</code>.
            </p>
            <a href="/api/listings" className="font-bold text-brand underline underline-offset-2 hover:text-accent">
              Open API response
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
