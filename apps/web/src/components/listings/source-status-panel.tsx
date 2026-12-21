import { AlertTriangle, Building2, CheckCircle2, ChevronDown, Clock, Music2, RefreshCw } from "lucide-react";
import { formatRelativeTime } from "@rentlens/shared";
import type { ListingSourceStatusInfo } from "@/lib/api";
import { cn } from "@/lib/cn";

function SourceIcon({ kind }: { kind: string }) {
  if (kind === "video_social") return <Music2 className="h-4 w-4" />;
  return <Building2 className="h-4 w-4" />;
}

function kindLabel(kind: string): string {
  return kind === "video_social" ? "Video app" : "Property portal";
}

function runStatus(source: ListingSourceStatusInfo): {
  label: string;
  tone: "ok" | "warn" | "error" | "idle";
  icon: typeof CheckCircle2;
} {
  const status = source.lastRun?.status;
  if (status === "success") return { label: "Synced", tone: "ok", icon: CheckCircle2 };
  if (status === "running") return { label: "Syncing…", tone: "warn", icon: Clock };
  if (status === "failed") return { label: "Failed", tone: "error", icon: AlertTriangle };
  return { label: "Not synced yet", tone: "idle", icon: Clock };
}

export function SourceStatusPanel({
  sources,
  loading,
  refreshing,
  onRefresh,
}: {
  sources: ListingSourceStatusInfo[] | null;
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-moss">Listing collector</p>
          <h2 className="mt-1 font-display text-[1.6rem] font-medium leading-tight text-ink">Sources &amp; coverage</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
            Each platform runs through its own adapter behind one unified{" "}
            <code className="rounded bg-forest/[0.06] px-1.5 py-0.5 font-mono text-[11px]">ListingSource</code>{" "}
            interface. Sources are collected independently — one platform failing doesn&apos;t stop the others.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-forest px-4 text-[13px] font-semibold text-cream shadow-[0_10px_24px_-14px_rgba(18,58,44,0.9)] transition hover:bg-pine active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
        >
          <RefreshCw className={cn("h-4 w-4 text-ochre", refreshing && "animate-spin")} />
          {refreshing ? "Refreshing…" : "Refresh listings"}
        </button>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {loading || !sources
          ? [0, 1].map((index) => (
              <div key={index} className="h-40 animate-pulse rounded-2xl border border-line bg-cream/60" />
            ))
          : sources.map((source) => {
              const status = runStatus(source);
              const StatusIcon = status.icon;
              const gaps = source.gaps.length > 0 ? source.gaps : (source.coverage?.gaps ?? []);
              const notes = source.coverage?.notes ?? [];
              return (
                <div key={source.source} className="flex flex-col rounded-2xl border border-line bg-cream/50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                          source.kind === "video_social" ? "bg-black text-[#25f4ee]" : "bg-[#0d3b66] text-white",
                        )}
                      >
                        <SourceIcon kind={source.kind} />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">{source.displayName}</p>
                        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {kindLabel(source.kind)} · {source.activeListings} active listing
                          {source.activeListings === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                        status.tone === "ok" && "bg-sage text-forest",
                        status.tone === "warn" && "bg-amber-soft text-amber-ink",
                        status.tone === "error" && "bg-danger-soft text-danger",
                        status.tone === "idle" && "bg-forest/[0.06] text-muted",
                      )}
                    >
                      <StatusIcon className="h-3 w-3" /> {status.label}
                    </span>
                  </div>

                  <div className="mt-3 text-xs leading-relaxed text-muted">
                    {source.lastRun ? (
                      <>
                        Last run{" "}
                        {source.lastRun.finishedAt ? formatRelativeTime(source.lastRun.finishedAt) : "in progress"} ·{" "}
                        {source.lastRun.listingsFetched} fetched ({source.lastRun.listingsNew} new,{" "}
                        {source.lastRun.listingsUpdated} updated, {source.lastRun.listingsUnchanged} unchanged)
                        {source.lastRun.listingsRemoved > 0 ? `, ${source.lastRun.listingsRemoved} removed` : ""}
                      </>
                    ) : (
                      "No collection run recorded yet."
                    )}
                  </div>

                  {source.lastRun?.status === "failed" && source.lastRun.errorMessage ? (
                    <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium leading-relaxed text-danger">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {source.lastRun.errorMessage}
                    </p>
                  ) : null}

                  {source.coverage ? (
                    <details className="group/coverage mt-3 rounded-xl border border-line bg-surface/80 px-3 py-2 text-xs">
                      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink-soft">
                        Coverage &amp; gaps · {source.coverage.regions.length} region
                        {source.coverage.regions.length === 1 ? "" : "s"}
                        <ChevronDown className="h-3.5 w-3.5 text-muted transition group-open/coverage:rotate-180" />
                      </summary>
                      <div className="mt-2 space-y-2 leading-relaxed text-muted">
                        {notes.length > 0 ? (
                          <ul className="list-inside list-disc space-y-1">
                            {notes.map((note) => (
                              <li key={note}>{note}</li>
                            ))}
                          </ul>
                        ) : null}
                        {gaps.length > 0 ? (
                          <div>
                            <p className="font-semibold text-ink-soft">Known gaps</p>
                            <ul className="mt-1 list-inside list-disc space-y-1">
                              {gaps.map((gap) => (
                                <li key={gap}>{gap}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    </details>
                  ) : null}
                </div>
              );
            })}
      </div>
    </section>
  );
}
