import Link from "next/link";
import { MapPin, Search } from "lucide-react";
import { PROPERTY_TYPE_LABELS, PROVINCE_OPTIONS } from "@/lib/format";

const MAX_PRICE_OPTIONS = [8000, 10000, 12000, 15000, 20000, 30000];

export interface SearchDefaults {
  location?: string;
  type?: string;
  maxPrice?: string;
  province?: string;
  bedroomsMin?: string;
}

const inputClass =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-sm font-medium text-ink placeholder:text-muted/70 focus:border-brand-mid focus:outline-none focus:ring-2 focus:ring-brand/10";

export function HeroSearchForm({ defaults = {} }: { defaults?: SearchDefaults }) {
  return (
    <form action="/search" method="get" className="rounded-xl bg-white p-3 shadow-lift sm:p-4">
      {defaults.province ? <input type="hidden" name="province" value={defaults.province} /> : null}
      <div className="flex items-center gap-2 border-b border-line px-1">
        <span className="border-b-[3px] border-accent px-3 pb-2.5 text-sm font-bold text-brand">Rent</span>
        <span className="ml-1 rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand">
          Rentals only
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 md:grid-cols-[1.4fr_1fr_1fr_auto]">
        <div className="relative">
          <label htmlFor="hero-location" className="sr-only">
            Location
          </label>
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="hero-location"
            name="location"
            defaultValue={defaults.location ?? ""}
            placeholder="Suburb, city or province — e.g. Midrand"
            className={`${inputClass} pl-9`}
          />
        </div>
        <div>
          <label htmlFor="hero-type" className="sr-only">
            Property type
          </label>
          <select id="hero-type" name="type" defaultValue={defaults.type ?? ""} className={`${inputClass} pr-9`}>
            <option value="">All property types</option>
            {Object.entries(PROPERTY_TYPE_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="hero-max-price" className="sr-only">
            Maximum rent
          </label>
          <select
            id="hero-max-price"
            name="maxPrice"
            defaultValue={defaults.maxPrice ?? ""}
            className={`${inputClass} pr-9`}
          >
            <option value="">Any budget</option>
            {MAX_PRICE_OPTIONS.map((price) => (
              <option key={price} value={price}>
                Up to R {price.toLocaleString("en-ZA")} p/m
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-6 text-sm font-bold text-white shadow-sm transition hover:bg-accent-dark active:scale-[0.98]"
        >
          <Search className="h-4 w-4" />
          Search
        </button>
      </div>
    </form>
  );
}

export function SidebarSearchForm({ defaults = {} }: { defaults?: SearchDefaults }) {
  const hasFilters = Boolean(
    defaults.location || defaults.type || defaults.maxPrice || defaults.province || defaults.bedroomsMin,
  );
  return (
    <form action="/search" method="get" className="rounded-xl border border-line bg-white p-4 shadow-card">
      <p className="text-sm font-extrabold text-brand">Refine your search</p>
      <div className="mt-4 space-y-3.5">
        <div>
          <label
            htmlFor="filter-location"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted"
          >
            Location
          </label>
          <input
            id="filter-location"
            name="location"
            defaultValue={defaults.location ?? ""}
            placeholder="Suburb, city or province"
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="filter-province"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted"
          >
            Province
          </label>
          <select
            id="filter-province"
            name="province"
            defaultValue={defaults.province ?? ""}
            className={`${inputClass} pr-9`}
          >
            <option value="">All provinces</option>
            {PROVINCE_OPTIONS.map((province) => (
              <option key={province.code} value={province.code}>
                {province.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-type" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted">
            Property type
          </label>
          <select id="filter-type" name="type" defaultValue={defaults.type ?? ""} className={`${inputClass} pr-9`}>
            <option value="">All property types</option>
            {Object.entries(PROPERTY_TYPE_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-bedrooms"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted"
          >
            Bedrooms
          </label>
          <select
            id="filter-bedrooms"
            name="bedroomsMin"
            defaultValue={defaults.bedroomsMin ?? ""}
            className={`${inputClass} pr-9`}
          >
            <option value="">Any bedrooms</option>
            <option value="1">1+ bedrooms</option>
            <option value="2">2+ bedrooms</option>
            <option value="3">3+ bedrooms</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="filter-max-price"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted"
          >
            Maximum rent
          </label>
          <select
            id="filter-max-price"
            name="maxPrice"
            defaultValue={defaults.maxPrice ?? ""}
            className={`${inputClass} pr-9`}
          >
            <option value="">Any budget</option>
            {MAX_PRICE_OPTIONS.map((price) => (
              <option key={price} value={price}>
                Up to R {price.toLocaleString("en-ZA")} p/m
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand text-sm font-bold text-white transition hover:bg-brand-dark active:scale-[0.98]"
      >
        <Search className="h-4 w-4" />
        Update results
      </button>
      {hasFilters ? (
        <Link
          href="/search"
          className="mt-3 block text-center text-xs font-semibold text-muted underline hover:text-brand"
        >
          Clear all filters
        </Link>
      ) : null}
    </form>
  );
}
