import Link from "next/link";
import { Building2, Menu, Search, UserRound } from "lucide-react";

const NAV = [
  { href: "/search", label: "Rent", active: true },
  { href: "/search", label: "Property advice" },
  { href: "/search", label: "Agencies" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Rental Property (mock) home">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-brand text-white">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[17px] font-extrabold tracking-tight text-brand">
              Rental<span className="text-accent">Property</span>
            </span>
            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
              Mock portal · RentLens
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={
                item.active
                  ? "relative py-5 text-sm font-bold text-brand after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t after:bg-accent"
                  : "py-5 text-sm font-semibold text-ink-soft transition hover:text-brand"
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/search"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[13px] font-semibold text-ink-soft transition hover:border-brand/30 hover:text-brand lg:hidden"
            aria-label="Search rentals"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/search"
            className="hidden h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold text-ink-soft transition hover:text-brand sm:inline-flex"
          >
            <UserRound className="h-4 w-4" />
            Sign in
          </Link>
          <Link
            href="/search"
            className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-[13px] font-bold text-white shadow-sm transition hover:bg-accent-dark"
          >
            List your property
          </Link>
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-md border border-line text-ink-soft lg:hidden"
            aria-label="Open menu (decorative in mock)"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
