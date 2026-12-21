import type { SearchProfile, SearchProfileInput } from "./profile.js";
import type { DraftArea } from "./locations.js";

/** Format whole rand with spaces as thousands separators: R11 000 */
export function formatZar(amount: number, options: { decimals?: boolean } = {}): string {
  const rounded = options.decimals ? Math.round(amount * 100) / 100 : Math.round(amount);
  const [whole, fraction] = String(Math.abs(rounded)).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const sign = rounded < 0 ? "-" : "";
  const decimals = options.decimals && fraction ? `.${fraction.padEnd(2, "0")}` : "";
  return `${sign}R${grouped}${decimals}`;
}

export function zarToCents(rand: number): number {
  return Math.round(rand * 100);
}

export function centsToZar(cents: number): number {
  return Math.round(cents) / 100;
}

export function formatBedrooms(min: number, max: number | null): string {
  if (min === 0 && max == null) return "Any bedrooms";
  if (max == null) return min >= 10 ? "10+ bedrooms" : `${min}+ bedrooms`;
  if (min === 0) return `Up to ${max} bedroom${max === 1 ? "" : "s"}`;
  if (min === max) return `${min} bedroom${min === 1 ? "" : "s"}`;
  return `${min}–${max} bedrooms`;
}

export function formatBathrooms(min: number, max: number | null): string {
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  if (min === 0 && max == null) return "Any bathrooms";
  if (max == null) return `${fmt(min)}+ bathrooms`;
  if (min === 0) return `Up to ${fmt(max)} bathrooms`;
  if (min === max) return `${fmt(min)} bathroom${min === 1 ? "" : "s"}`;
  return `${fmt(min)}–${fmt(max)} bathrooms`;
}

export function formatMoveInDate(value: string | null): string {
  if (!value) return "Flexible";
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return value;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const diffMs = now.getTime() - date.getTime();
  if (Number.isNaN(diffMs)) return iso;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatAreaKind(kind: DraftArea["kind"]): string {
  switch (kind) {
    case "province":
      return "Province";
    case "municipality":
      return "Municipality";
    case "city":
      return "City";
    case "town":
      return "Town";
    case "suburb":
      return "Suburb";
    case "map_area":
      return "Map radius";
  }
}

export function formatAreaSummary(area: Pick<DraftArea, "kind" | "label" | "radiusKm">): string {
  if (area.kind === "map_area") return area.label;
  return area.label;
}

export function profileHeadline(
  profile: Pick<SearchProfile | SearchProfileInput, "areas" | "budgetMaxZar" | "bedroomsMin" | "bedroomsMax">,
): string {
  const place = profile.areas[0]?.label.split(",")[0] ?? "South Africa";
  const extra = profile.areas.length > 1 ? ` +${profile.areas.length - 1}` : "";
  return `${place}${extra} · ${formatBedrooms(profile.bedroomsMin, profile.bedroomsMax)} · up to ${formatZar(profile.budgetMaxZar)}`;
}

/** Compute the earliest date (YYYY-MM-DD) the UI should accept as a move-in date. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
