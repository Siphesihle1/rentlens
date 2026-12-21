import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { queryPortalListings } from "@rentlens/mock-data";
import { HeroSearchForm, SidebarSearchForm } from "@/components/search-form";
import { ListingCard } from "@/components/listing-card";
import { provinceName } from "@/lib/format";

export const metadata = { title: "Rental search" };

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const location = first(params.location).trim();
  const type = first(params.type).trim();
  const maxPriceRaw = first(params.maxPrice).trim();
  const province = first(params.province).trim();
  const bedroomsMinRaw = first(params.bedroomsMin).trim();
  const pageRaw = Number(first(params.page) || "1");
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
  const maxPrice = Number(maxPriceRaw) || undefined;
  const bedroomsMin = Number(bedroomsMinRaw) || undefined;

  const pageSize = 9;
  const result = queryPortalListings({
    page,
    pageSize,
    q: location || undefined,
    propertyType: type || undefined,
    province: province || undefined,
    maxPrice,
    bedroomsMin,
  });

  const hasFilters = Boolean(location || type || maxPriceRaw || province || bedroomsMinRaw);
  const heading = location
    ? `Rental properties matching “${location}”`
    : province
      ? `Rental properties in ${provinceName(province)}`
      : "Rental properties in South Africa";

  const buildPageHref = (target: number): string => {
    const next = new URLSearchParams();
    if (location) next.set("location", location);
    if (province) next.set("province", province);
    if (type) next.set("type", type);
    if (bedroomsMinRaw) next.set("bedroomsMin", bedroomsMinRaw);
    if (maxPriceRaw) next.set("maxPrice", maxPriceRaw);
    if (target > 1) next.set("page", String(target));
    const query = next.toString();
    return query ? `/search?${query}` : "/search";
  };

  return (
    <>
      <section className="relative overflow-hidden bg-brand pb-10 pt-6 text-white">
        <div className="pointer-events-none absolute inset-0 bg-hero-grid opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-xs font-semibold text-white/60" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-white/85">Rent</span>
            <span>/</span>
            <span className="text-white/85">Search</span>
          </nav>
          <div className="mt-4 max-w-5xl">
            <HeroSearchForm defaults={{ location, type, maxPrice: maxPriceRaw, province }} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside>
            <SidebarSearchForm
              defaults={{ location, type, maxPrice: maxPriceRaw, province, bedroomsMin: bedroomsMinRaw }}
            />
          </aside>

          <div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-brand">{heading}</h1>
                <p className="mt-1 text-sm text-muted">
                  {result.pagination.total} rental propert{result.pagination.total === 1 ? "y" : "ies"} found
                  {result.pagination.totalPages > 1
                    ? ` · page ${result.pagination.page} of ${result.pagination.totalPages}`
                    : ""}
                </p>
              </div>
              {hasFilters ? (
                <Link
                  href="/search"
                  className="text-xs font-bold text-brand underline underline-offset-2 hover:text-accent"
                >
                  Clear filters
                </Link>
              ) : null}
            </div>

            {result.data.length > 0 ? (
              <>
                <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {result.data.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>

                {result.pagination.totalPages > 1 ? (
                  <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
                    {result.pagination.page > 1 ? (
                      <Link
                        href={buildPageHref(result.pagination.page - 1)}
                        className="inline-flex h-10 items-center gap-1 rounded-md border border-line bg-white px-3 text-sm font-bold text-brand transition hover:border-brand/30"
                      >
                        <ChevronLeft className="h-4 w-4" /> Previous
                      </Link>
                    ) : null}
                    {Array.from({ length: result.pagination.totalPages }, (_, index) => index + 1).map((pageNumber) => (
                      <Link
                        key={pageNumber}
                        href={buildPageHref(pageNumber)}
                        aria-current={pageNumber === result.pagination.page ? "page" : undefined}
                        className={
                          pageNumber === result.pagination.page
                            ? "grid h-10 w-10 place-items-center rounded-md bg-brand text-sm font-bold text-white"
                            : "grid h-10 w-10 place-items-center rounded-md border border-line bg-white text-sm font-bold text-brand transition hover:border-brand/30"
                        }
                      >
                        {pageNumber}
                      </Link>
                    ))}
                    {result.pagination.hasMore ? (
                      <Link
                        href={buildPageHref(result.pagination.page + 1)}
                        className="inline-flex h-10 items-center gap-1 rounded-md border border-line bg-white px-3 text-sm font-bold text-brand transition hover:border-brand/30"
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </Link>
                    ) : null}
                  </nav>
                ) : null}
              </>
            ) : (
              <div className="mt-5 rounded-xl border border-line bg-white p-10 text-center shadow-card">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-tint text-brand">
                  <SearchX className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-brand">No rental properties match your search</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Try widening your budget, choosing another property type, or searching a different suburb or city.
                </p>
                <Link
                  href="/search"
                  className="mt-5 inline-flex h-10 items-center rounded-md bg-accent px-5 text-sm font-bold text-white transition hover:bg-accent-dark"
                >
                  View all rentals
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
