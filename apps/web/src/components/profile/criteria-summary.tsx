import { Ban, CalendarDays, Check, CircleDot, Lock, Ruler, Sparkles, Wallet } from "lucide-react";
import {
  PROPERTY_TYPES,
  amenityLabel,
  formatAreaKind,
  formatBathrooms,
  formatBedrooms,
  formatMoveInDate,
  formatZar,
  type Dealbreaker,
  type DraftArea,
} from "@rentlens/shared";

export interface CriteriaView {
  areas: DraftArea[];
  budgetMaxZar: number | null;
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  bathroomsMin: number | null;
  bathroomsMax: number | null;
  propertyTypes: string[];
  moveInDate: string | null;
  requiredAmenities: string[];
  preferredAmenities: string[];
  dealbreakers: Dealbreaker[];
}

const PROPERTY_LABEL = Object.fromEntries(PROPERTY_TYPES.map((p) => [p.code, p.label]));

export function CriteriaSummary({ profile }: { profile: CriteriaView }) {
  const required = profile.requiredAmenities.map((code) => amenityLabel(code));
  const preferred = profile.preferredAmenities.map((code) => amenityLabel(code));
  const hasMandatory = required.length > 0 || profile.dealbreakers.length > 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            <CircleDot className="h-3.5 w-3.5 text-moss" /> Where
          </p>
          <ul className="mt-2.5 space-y-2">
            {profile.areas.map((area, index) => (
              <li key={`${area.label}-${index}`}>
                <p className="text-sm font-semibold leading-snug text-ink">{area.label}</p>
                <p className="text-[11px] font-medium text-muted">
                  {formatAreaKind(area.kind)}
                  {area.radiusKm ? ` · ${area.radiusKm} km` : ""}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            <Wallet className="h-3.5 w-3.5 text-moss" /> Budget
          </p>
          <p className="mt-2.5 font-display text-3xl font-semibold text-ink">
            {profile.budgetMaxZar != null ? formatZar(profile.budgetMaxZar) : "Not set"}
          </p>
          <p className="mt-0.5 text-xs text-muted">maximum per month</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            <Ruler className="h-3.5 w-3.5 text-moss" /> Size &amp; type
          </p>
          <p className="mt-2.5 text-sm font-semibold leading-snug text-ink">
            {formatBedrooms(profile.bedroomsMin ?? 0, profile.bedroomsMax)}
          </p>
          <p className="text-sm font-semibold leading-snug text-ink">
            {formatBathrooms(profile.bathroomsMin ?? 0, profile.bathroomsMax)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {profile.propertyTypes.length > 0
              ? profile.propertyTypes.map((code) => PROPERTY_LABEL[code] ?? code).join(" · ")
              : "Any property type"}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            <CalendarDays className="h-3.5 w-3.5 text-moss" /> Move-in
          </p>
          <p className="mt-2.5 font-display text-2xl font-semibold text-ink">{formatMoveInDate(profile.moveInDate)}</p>
          <p className="mt-0.5 text-xs text-muted">{profile.moveInDate ? "target date" : "no fixed date"}</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-forest/15 bg-forest p-5 text-cream shadow-card">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.12]" />
          <div className="relative flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-ochre">
              <Lock className="h-3.5 w-3.5" /> Mandatory criteria
            </p>
            <span className="rounded-full bg-ochre/20 px-2.5 py-1 text-[10px] font-bold text-ochre">Never relaxed</span>
          </div>
          <p className="relative mt-2 text-[13px] leading-relaxed text-sage/75">
            Hard requirements. RentLens filters listings against these and will never quietly drop one to show more
            results.
          </p>

          {hasMandatory ? (
            <div className="relative mt-4 space-y-4">
              {required.length > 0 ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/55">Must have</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {required.map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full bg-cream/10 px-2.5 py-1 text-xs font-semibold text-cream"
                      >
                        <Check className="h-3 w-3 text-ochre" strokeWidth={3} /> {label}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
              {profile.dealbreakers.length > 0 ? (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sage/55">Dealbreakers — avoid</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profile.dealbreakers.map((item) => (
                      <span
                        key={item.code}
                        className="inline-flex items-center gap-1 rounded-full border border-clay/40 bg-clay/15 px-2.5 py-1 text-xs font-semibold text-[#f4c7b5]"
                      >
                        <Ban className="h-3 w-3" /> {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="relative mt-4 rounded-xl bg-pine/50 px-3.5 py-3 text-[13px] leading-relaxed text-sage/75">
              No extra must-haves or dealbreakers yet — your areas, budget and size limits are the mandatory criteria.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-ochre/30 bg-amber-soft/70 p-5 shadow-card">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-ink">
            <Sparkles className="h-3.5 w-3.5" /> Preferences
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-amber-ink/80">
            Nice-to-haves that influence ranking — they never override a mandatory criterion.
          </p>
          {preferred.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {preferred.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-ochre/50 bg-surface/70 px-2.5 py-1 text-xs font-semibold text-amber-ink"
                >
                  {label}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-ochre/40 bg-surface/50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-ink/70">
              No preferences yet. Add a few nice-to-haves when editing this profile to help rank future matches.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
