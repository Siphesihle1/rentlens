"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronLeft, ChevronRight, Info, Pencil, Plus, RefreshCw, Search } from "lucide-react";
import { PhaseEmpty } from "@/components/dashboard/phase-empty";
import { CriteriaSummary } from "@/components/profile/criteria-summary";
import { ListingResultCard } from "@/components/listings/listing-result-card";
import { SourceStatusPanel } from "@/components/listings/source-status-panel";
import { ApiError, api, type ListingPage, type ListingSourceStatusInfo } from "@/lib/api";
import { useToast } from "@/lib/toast";
import { useProfiles } from "@/lib/use-profiles";
import { useQueryParam } from "@/lib/use-query-param";
import { cn } from "@/lib/cn";

const PAGE_SIZE = 9;

function sourceName(sources: ListingSourceStatusInfo[] | null, id: string): string {
  return (
    sources?.find((source) => source.source === id)?.displayName ??
    (id === "property_portal" ? "Rental Property (mock)" : id === "video_content_app" ? "RentTok (mock)" : id)
  );
}

function ListingsSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="h-[420px] animate-pulse rounded-3xl border border-line bg-surface/70" />
      ))}
    </div>
  );
}

export default function SearchResultsPage() {
  const { profiles, loading } = useProfiles();
  const profileParam = useQueryParam("profile");
  const { toast } = useToast();
  const router = useRouter();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [listingPage, setListingPage] = useState<ListingPage | null>(null);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [sources, setSources] = useState<ListingSourceStatusInfo[] | null>(null);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!profiles || profiles.length === 0) return;
    if (profileParam && profiles.some((p) => p.id === profileParam)) {
      setSelectedId(profileParam);
    } else if (!selectedId || !profiles.some((p) => p.id === selectedId)) {
      setSelectedId(profiles[0]!.id);
    }
  }, [profiles, profileParam, selectedId]);

  const loadSources = useCallback(async () => {
    try {
      const data = await api.listingSources();
      setSources(data);
    } catch {
      // Source status is supporting information — the listings themselves still render.
      setSources((current) => current ?? []);
    } finally {
      setSourcesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const loadListings = useCallback(async (profileId: string, targetPage: number, signal?: AbortSignal) => {
    setListingsLoading(true);
    setListingsError(null);
    try {
      const data = await api.listings({ profileId, page: targetPage, pageSize: PAGE_SIZE }, signal);
      setListingPage(data);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setListingsError(error instanceof ApiError ? error.message : "Could not load collected listings.");
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    void loadListings(selectedId, page, controller.signal);
    return () => controller.abort();
  }, [selectedId, page, loadListings]);

  const selected = profiles?.find((p) => p.id === selectedId) ?? null;

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const summary = await api.refreshListings({ mode: "full" });
      const fetched = summary.runs.reduce((total, run) => total + run.listingsFetched, 0);
      const failed = summary.runs.filter((run) => run.status !== "success");
      toast({
        title:
          summary.status === "success"
            ? "Listings refreshed"
            : summary.status === "partial"
              ? "Listings refreshed with warnings"
              : "Listing refresh failed",
        description:
          `${fetched} listing${fetched === 1 ? "" : "s"} checked · ${summary.totalNew} new · ${summary.totalUpdated} updated` +
          (failed.length > 0 ? ` · ${failed.map((run) => sourceName(sources, run.source)).join(", ")} failed` : ""),
        variant: summary.status === "success" ? "success" : summary.status === "partial" ? "info" : "error",
      });
      await loadSources();
      if (selectedId) await loadListings(selectedId, page);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.push("/login");
        return;
      }
      toast({
        title: "Could not refresh listings",
        description: error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    } finally {
      setRefreshing(false);
    }
  }

  const activeTotal = (sources ?? []).reduce((total, source) => total + source.activeListings, 0);
  const hasCollectedListings = activeTotal > 0;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-moss">Search results</p>
          <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-ink sm:text-[2.6rem]">
            Listings collected for your search
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            One consistent result set pulled from every connected listing source, normalised and tied back to its
            original advert. Pick a profile to see what the collector found in your areas and budget.
          </p>
        </div>
        <Link
          href="/dashboard/profiles/new"
          className="inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition hover:border-moss/40 hover:bg-cream"
        >
          <Plus className="h-4 w-4 text-moss" /> New profile
        </Link>
      </header>

      {loading ? (
        <div className="space-y-4">
          <div className="h-12 w-full max-w-xl animate-pulse rounded-full bg-surface/80" />
          <div className="h-56 animate-pulse rounded-3xl border border-line bg-surface/70" />
        </div>
      ) : !profiles || profiles.length === 0 ? (
        <PhaseEmpty
          phase="Needs a search profile"
          icon={Search}
          title="Create a search profile to see results here"
          description="Search results are driven entirely by your saved profiles. Describe what you're looking for and RentLens will know which listings to collect and where to look."
          steps={[
            { title: "Define your criteria", body: "Areas, budget, size, must-haves and dealbreakers." },
            {
              title: "We collect listings",
              body: "Property portal and video-tour sources are ingested automatically.",
            },
            { title: "You review matches", body: "Explainable results with provenance and missing info flagged." },
          ]}
          primary={{ href: "/dashboard/profiles/new", label: "Create a search profile" }}
          secondary={{ href: "/dashboard/profiles/new?mode=form", label: "Use the form instead" }}
        />
      ) : (
        <>
          {/* Profile selector */}
          <div className="flex flex-col gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Showing listings for</p>
            <div className="flex flex-wrap gap-2">
              {profiles.map((profile) => {
                const active = profile.id === selectedId;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => {
                      if (profile.id === selectedId) return;
                      setSelectedId(profile.id);
                      setPage(1);
                      setListingPage(null);
                    }}
                    aria-pressed={active}
                    className={cn(
                      "group flex max-w-full items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left transition active:scale-[0.98]",
                      active
                        ? "border-forest bg-forest text-cream shadow-[0_10px_24px_-16px_rgba(18,58,44,0.9)]"
                        : "border-line bg-surface text-ink hover:border-moss/40 hover:bg-cream",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{profile.name}</span>
                      <span className={cn("block text-[11px] font-medium", active ? "text-sage/70" : "text-muted")}>
                        {profile.areas.length} area{profile.areas.length === 1 ? "" : "s"} ·{" "}
                        {profile.propertyTypes.length > 0
                          ? `${profile.propertyTypes.length} property type${profile.propertyTypes.length === 1 ? "" : "s"}`
                          : "any property type"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-medium text-ink">{selected.name}</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Collected listings are matched on your search areas and maximum budget. Mandatory amenity filters
                    and preference ranking arrive in Phase 4.
                  </p>
                </div>
                <Link
                  href={`/dashboard/profiles/${selected.id}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit criteria
                </Link>
              </div>

              <CriteriaSummary profile={selected} />

              <SourceStatusPanel
                sources={sources}
                loading={sourcesLoading}
                refreshing={refreshing}
                onRefresh={handleRefresh}
              />

              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-moss">Collected listings</p>
                    <h2 className="mt-1 font-display text-[1.9rem] font-medium leading-tight text-ink">
                      {listingsLoading
                        ? "Fetching listings…"
                        : `${listingPage?.total ?? 0} listing${(listingPage?.total ?? 0) === 1 ? "" : "s"} in your areas & budget`}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {listingPage && listingPage.sourcesIncluded.length > 0
                        ? `Sources in this result set: ${listingPage.sourcesIncluded.map((id) => sourceName(sources, id)).join(" + ")}.`
                        : "Listings from every connected source appear together, each with its original link and provenance."}
                    </p>
                  </div>
                  {listingPage && listingPage.total > 0 ? (
                    <span className="rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted">
                      Page {listingPage.page} of {listingPage.totalPages || 1}
                    </span>
                  ) : null}
                </div>

                {listingsError ? (
                  <div
                    className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
                    role="alert"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="flex-1">
                      <p className="font-semibold">We couldn&apos;t load the collected listings</p>
                      <p className="mt-0.5 text-[13px]">{listingsError}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectedId && loadListings(selectedId, page)}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-semibold text-danger transition hover:bg-cream"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </button>
                  </div>
                ) : null}

                {listingsLoading ? (
                  <ListingsSkeleton />
                ) : listingPage && listingPage.listings.length > 0 ? (
                  <>
                    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
                      {listingPage.listings.map((listing) => (
                        <ListingResultCard key={listing.id} listing={listing} />
                      ))}
                    </div>

                    {listingPage.totalPages > 1 ? (
                      <div className="flex items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((current) => Math.max(1, current - 1))}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream disabled:pointer-events-none disabled:opacity-45"
                        >
                          <ChevronLeft className="h-4 w-4" /> Previous
                        </button>
                        <span className="px-2 text-[13px] font-semibold text-muted">
                          {listingPage.page} / {listingPage.totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={!listingPage.hasMore}
                          onClick={() => setPage((current) => current + 1)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream disabled:pointer-events-none disabled:opacity-45"
                        >
                          Next <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}

                    <div className="flex items-start gap-3 rounded-2xl border border-line bg-cream/70 px-4 py-3.5 text-[13px] leading-relaxed text-muted">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-moss" />
                      <p>
                        <span className="font-semibold text-ink-soft">Separate advertisements, one result set.</span>{" "}
                        The same apartment can appear from more than one source — for example a property portal listing
                        and a video tour of the same unit. Cross-source deduplication arrives in Phase 3, so both are
                        shown for now with their own source link and provenance.
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-card sm:p-10">
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-sage text-forest">
                      <Search className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-2xl font-medium text-ink">
                      {hasCollectedListings
                        ? "No collected listings match this profile yet"
                        : "No listings collected yet"}
                    </h3>
                    <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
                      {hasCollectedListings
                        ? "Listings have been collected, but none fall inside this profile's search areas and budget. Refresh the listings or adjust the profile's areas or maximum budget."
                        : "Run the listing collector to pull rental listings from the connected property portal and video app. You only need to do this once — scheduled refreshes keep them up to date."}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-forest px-5 text-[13px] font-semibold text-cream transition hover:bg-pine disabled:opacity-60"
                      >
                        <RefreshCw className={cn("h-4 w-4 text-ochre", refreshing && "animate-spin")} />
                        {refreshing
                          ? "Collecting…"
                          : hasCollectedListings
                            ? "Refresh listings"
                            : "Collect listings now"}
                      </button>
                      <Link
                        href={`/dashboard/profiles/${selected.id}`}
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-[13px] font-semibold text-ink transition hover:border-moss/40 hover:bg-cream"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit this profile
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
