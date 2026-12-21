import Link from "next/link";
import { Building2 } from "lucide-react";
import { PROVINCE_OPTIONS } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-brand-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-white/10 text-white">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold">
              Rental<span className="text-accent">Property</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            A mock rentals-only property portal built for the RentLens buildathon. It mimics the look and feel of a
            South African rental listings site and exposes a JSON API consumed by the RentLens listing collector.
          </p>
          <p className="mt-3 text-xs text-white/45">
            Not affiliated with any real South African property portal. Listings, agents and phone numbers are
            fictional.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">Rent by province</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-white/70">
            {PROVINCE_OPTIONS.map((province) => (
              <li key={province.code}>
                <Link href={`/search?province=${province.code}`} className="transition hover:text-white">
                  {province.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">For developers</p>
          <ul className="mt-3 space-y-1.5 text-sm text-white/70">
            <li>
              <a href="/api/listings" className="transition hover:text-white">
                GET /api/listings
              </a>
            </li>
            <li>
              <a href="/api/coverage" className="transition hover:text-white">
                GET /api/coverage
              </a>
            </li>
            <li>
              <a href="/api/health" className="transition hover:text-white">
                GET /api/health
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/40">
        © 2026 Rental Property (mock) · Built for RentLens Phase 2
      </div>
    </footer>
  );
}
