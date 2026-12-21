"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CalendarDays,
  Check,
  ChevronDown,
  Home,
  Lock,
  Quote,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  PROPERTY_TYPES,
  formatZar,
  searchProfileInputSchema,
  suggestProfileName,
  todayIso,
  type AmenityCode,
  type Dealbreaker,
  type DraftArea,
  type ProfileFormValues,
  type PropertyTypeCode,
  type SearchProfileInput,
} from "@rentlens/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { AmenityPicker } from "./amenity-picker";
import { AreasEditor } from "./areas-editor";
import { DealbreakersEditor } from "./dealbreakers-editor";

const BUDGET_PRESETS = [6000, 8000, 11000, 15000, 20000];

function formatBudgetInput(value: number | null): string {
  if (value == null) return "";
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function validateProfileForm(values: ProfileFormValues): {
  input: SearchProfileInput | null;
  errors: Record<string, string>;
} {
  const candidate = {
    ...values,
    name: values.name.trim() || suggestProfileName(values.areas, values.budgetMaxZar),
    description: values.description?.trim() ? values.description.trim() : null,
    budgetMaxZar: values.budgetMaxZar,
    bedroomsMin: values.bedroomsMin ?? 0,
    bathroomsMin: values.bathroomsMin ?? 0,
  };
  const parsed = searchProfileInputSchema.safeParse(candidate);
  if (parsed.success) return { input: parsed.data, errors: {} };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const rawKey = issue.path.map(String).join(".") || "_root";
    const key = rawKey.startsWith("areas") ? "areas" : rawKey.startsWith("dealbreakers") ? "dealbreakers" : rawKey;
    if (!errors[key]) errors[key] = issue.message;
  }
  return { input: null, errors };
}

function SectionCard({
  step,
  title,
  description,
  badge,
  tone = "neutral",
  error,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  badge?: ReactNode;
  tone?: "neutral" | "forest" | "amber";
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <section
      data-error={error ? "true" : undefined}
      className={cn(
        "rounded-3xl border bg-surface p-5 shadow-card sm:p-7",
        error ? "border-danger/50 ring-2 ring-danger/10" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-base font-semibold",
              tone === "forest"
                ? "bg-forest text-ochre"
                : tone === "amber"
                  ? "bg-amber-soft text-amber-ink"
                  : "bg-sage text-forest",
            )}
          >
            {step}
          </span>
          <div>
            <h2 className="font-display text-[1.45rem] font-medium leading-tight text-ink">{title}</h2>
            {description ? (
              <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">{description}</p>
            ) : null}
          </div>
        </div>
        {badge}
      </div>
      <div className="mt-5">{children}</div>
      {error ? (
        <p
          className="mt-4 flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-semibold text-danger"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </section>
  );
}

function PillGroup<T extends number>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-w-[3rem] rounded-xl border px-3 py-2 text-[13px] font-semibold transition active:scale-[0.97]",
              active
                ? "border-forest bg-forest text-cream shadow-[0_6px_14px_-8px_rgba(18,58,44,0.8)]"
                : "border-line-strong bg-surface text-ink-soft hover:border-moss/40 hover:bg-cream hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface ProfileFormProps {
  initialValues: ProfileFormValues;
  mode: "create" | "edit";
  submitting: boolean;
  submitLabel?: string;
  onSubmit: (input: SearchProfileInput) => void | Promise<void>;
  onCancel?: () => void;
}

export function ProfileForm({ initialValues, mode, submitting, submitLabel, onSubmit, onCancel }: ProfileFormProps) {
  const [values, setValues] = useState<ProfileFormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attempted, setAttempted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const today = useMemo(() => todayIso(), []);

  const { input: validInput, errors: liveErrors } = useMemo(() => validateProfileForm(values), [values]);

  useEffect(() => {
    if (attempted) setErrors(liveErrors);
  }, [attempted, liveErrors]);

  function update<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleRequired(code: string) {
    const amenity = code as AmenityCode;
    const isSelected = values.requiredAmenities.includes(amenity);
    if (isSelected) {
      update(
        "requiredAmenities",
        values.requiredAmenities.filter((a) => a !== amenity),
      );
    } else {
      update("requiredAmenities", [...values.requiredAmenities, amenity]);
      if (values.preferredAmenities.includes(amenity)) {
        update(
          "preferredAmenities",
          values.preferredAmenities.filter((a) => a !== amenity),
        );
      }
    }
  }

  function togglePreferred(code: string) {
    const amenity = code as AmenityCode;
    if (values.requiredAmenities.includes(amenity)) return;
    const isSelected = values.preferredAmenities.includes(amenity);
    update(
      "preferredAmenities",
      isSelected ? values.preferredAmenities.filter((a) => a !== amenity) : [...values.preferredAmenities, amenity],
    );
  }

  function togglePropertyType(code: PropertyTypeCode) {
    const isSelected = values.propertyTypes.includes(code);
    update(
      "propertyTypes",
      isSelected ? values.propertyTypes.filter((t) => t !== code) : [...values.propertyTypes, code],
    );
  }

  function handleAreasChange(areas: DraftArea[]) {
    update("areas", areas);
  }

  function handleDealbreakersChange(dealbreakers: Dealbreaker[]) {
    update("dealbreakers", dealbreakers);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setAttempted(true);
    const result = validateProfileForm(values);
    setErrors(result.errors);
    if (!result.input) {
      requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLElement>('[data-error="true"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    void onSubmit(result.input);
  }

  const suggestedName = suggestProfileName(values.areas, values.budgetMaxZar);
  const errorCount = Object.keys(errors).length;
  const budgetDisplay = formatBudgetInput(values.budgetMaxZar);
  const mandatoryCount = values.requiredAmenities.length + values.dealbreakers.length;

  const bedroomMinOptions = [
    { value: 0, label: "Any" },
    { value: 1, label: "1" },
    { value: 2, label: "2" },
    { value: 3, label: "3" },
    { value: 4, label: "4" },
    { value: 5, label: "5+" },
  ];
  const bedroomMaxOptions = Array.from({ length: 10 }, (_, i) => i + 1).filter(
    (n) => n >= Math.max(1, values.bedroomsMin),
  );
  const bathroomMinOptions = [
    { value: 0, label: "Any" },
    { value: 1, label: "1" },
    { value: 1.5, label: "1.5" },
    { value: 2, label: "2" },
    { value: 2.5, label: "2.5" },
    { value: 3, label: "3+" },
  ];
  const bathroomMaxOptions: number[] = [];
  for (let v = Math.max(1, Math.ceil(values.bathroomsMin * 2) / 2); v <= 5; v += 0.5) bathroomMaxOptions.push(v);

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      {attempted && errorCount > 0 ? (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">
              Please fix {errorCount === 1 ? "one field" : `${errorCount} fields`} before saving.
            </p>
            <p className="mt-0.5 text-[13px] text-danger/85">
              The highlighted sections below need your attention — nothing has been saved yet.
            </p>
          </div>
        </div>
      ) : null}

      {/* 1 — Name & brief */}
      <SectionCard
        step={1}
        title="Name this search"
        description="A short label so you can tell your profiles apart in the dashboard."
        error={errors.name}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Profile name" htmlFor="profile-name" hint={`Leave blank and we'll use “${suggestedName}”.`}>
            <Input
              id="profile-name"
              name="name"
              value={values.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder={suggestedName}
              maxLength={80}
              invalid={Boolean(errors.name)}
            />
          </Field>
        </div>

        {values.description ? (
          <details className="group mt-4 rounded-2xl border border-line bg-cream/70 px-4 py-3 open:bg-cream">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[13px] font-semibold text-ink-soft">
              <span className="inline-flex items-center gap-2">
                <Quote className="h-3.5 w-3.5 text-moss" /> Original brief (natural language)
              </span>
              <ChevronDown className="h-4 w-4 text-muted transition group-open:rotate-180" />
            </summary>
            <blockquote className="mt-3 border-l-2 border-ochre/60 pl-3.5 text-[13.5px] italic leading-relaxed text-ink-soft">
              {values.description}
            </blockquote>
            <p className="mt-2 pl-3.5 text-xs text-muted">
              Kept with this profile as provenance of what you originally asked for.
            </p>
          </details>
        ) : null}
      </SectionCard>

      {/* 2 — Areas */}
      <SectionCard
        step={2}
        title="Where you want to live"
        description="Add one or more provinces, municipalities, cities, towns or suburbs — or a radius around a pin on the map."
        badge={
          <Badge tone="forest">
            <Lock className="h-3 w-3 text-ochre" /> Mandatory
          </Badge>
        }
        error={errors.areas}
      >
        <AreasEditor areas={values.areas} onChange={handleAreasChange} />
      </SectionCard>

      {/* 3 — Budget, size, timing */}
      <SectionCard
        step={3}
        title="Budget, size & timing"
        description="Your monthly rent ceiling in rand, how many rooms you need, and when you'd like to move in."
        badge={
          <Badge tone="forest">
            <Wallet className="h-3 w-3 text-ochre" /> Budget is mandatory
          </Badge>
        }
      >
        <div className="space-y-6">
          {/* Budget */}
          <div data-error={errors.budgetMaxZar ? "true" : undefined}>
            <Field
              label="Maximum monthly budget"
              htmlFor="budget"
              error={errors.budgetMaxZar}
              hint={
                values.budgetMaxZar != null
                  ? `${formatZar(values.budgetMaxZar)} per month — rent only; we'll track fees and utilities separately in a later phase.`
                  : "Enter the most you're willing to pay in rent each month (ZAR)."
              }
            >
              <div className="relative max-w-sm">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-semibold text-moss">
                  R
                </span>
                <Input
                  id="budget"
                  name="budgetMaxZar"
                  inputMode="numeric"
                  autoComplete="off"
                  value={budgetDisplay}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 7);
                    update("budgetMaxZar", digits ? Number(digits) : null);
                  }}
                  placeholder="11 000"
                  className="h-13 pl-9 pr-20 font-display text-xl font-semibold"
                  invalid={Boolean(errors.budgetMaxZar)}
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                  per month
                </span>
              </div>
            </Field>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted">Quick set:</span>
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => update("budgetMaxZar", preset)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-[0.97]",
                    values.budgetMaxZar === preset
                      ? "border-forest bg-forest text-cream"
                      : "border-line-strong bg-surface text-ink-soft hover:border-moss/40 hover:bg-cream",
                  )}
                >
                  {formatZar(preset)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
            {/* Bedrooms */}
            <div>
              <p className="text-sm font-semibold text-ink">Bedrooms</p>
              <p className="mb-2.5 mt-1 text-[13px] text-muted">Minimum you need</p>
              <PillGroup
                ariaLabel="Minimum bedrooms"
                options={bedroomMinOptions}
                value={Math.min(5, values.bedroomsMin) as 0 | 1 | 2 | 3 | 4 | 5}
                onChange={(min) => {
                  const next = { ...values, bedroomsMin: min };
                  if (min === 0 && values.bedroomsMax == null) {
                    update("bedroomsMin", 0);
                    return;
                  }
                  if (values.bedroomsMax != null && values.bedroomsMax < min) next.bedroomsMax = null;
                  setValues(next);
                }}
              />
              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="bedrooms-max" className="text-xs font-semibold text-muted">
                  Maximum
                </label>
                <select
                  id="bedrooms-max"
                  value={values.bedroomsMax ?? ""}
                  onChange={(e) => update("bedroomsMax", e.target.value ? Number(e.target.value) : null)}
                  className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink focus:border-moss focus:outline-none focus:ring-4 focus:ring-moss/10"
                >
                  <option value="">No maximum</option>
                  {bedroomMaxOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bathrooms */}
            <div>
              <p className="text-sm font-semibold text-ink">Bathrooms</p>
              <p className="mb-2.5 mt-1 text-[13px] text-muted">Minimum you need</p>
              <PillGroup
                ariaLabel="Minimum bathrooms"
                options={bathroomMinOptions}
                value={values.bathroomsMin as 0 | 1 | 1.5 | 2 | 2.5 | 3}
                onChange={(min) => {
                  const next = { ...values, bathroomsMin: min };
                  if (values.bathroomsMax != null && values.bathroomsMax < min) next.bathroomsMax = null;
                  setValues(next);
                }}
              />
              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="bathrooms-max" className="text-xs font-semibold text-muted">
                  Maximum
                </label>
                <select
                  id="bathrooms-max"
                  value={values.bathroomsMax ?? ""}
                  onChange={(e) => update("bathroomsMax", e.target.value ? Number(e.target.value) : null)}
                  className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink focus:border-moss focus:outline-none focus:ring-4 focus:ring-moss/10"
                >
                  <option value="">No maximum</option>
                  {bathroomMaxOptions.map((n) => (
                    <option key={n} value={n}>
                      {Number.isInteger(n) ? n : n.toFixed(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {errors.bedroomsMax || errors.bathroomsMax ? (
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-danger">
              <AlertCircle className="h-3.5 w-3.5" /> {errors.bedroomsMax ?? errors.bathroomsMax}
            </p>
          ) : null}

          {/* Property types */}
          <div className="border-t border-line pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-ink">Property types</p>
              <p className="text-[13px] text-muted">
                {values.propertyTypes.length === 0
                  ? "None selected means any property type"
                  : `${values.propertyTypes.length} selected`}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {PROPERTY_TYPES.map((type) => {
                const active = values.propertyTypes.includes(type.code);
                return (
                  <button
                    key={type.code}
                    type="button"
                    aria-pressed={active}
                    title={type.hint}
                    onClick={() => togglePropertyType(type.code)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition active:scale-[0.97]",
                      active
                        ? "border-forest bg-forest text-cream shadow-[0_6px_14px_-8px_rgba(18,58,44,0.8)]"
                        : "border-line-strong bg-surface text-ink-soft hover:border-moss/40 hover:bg-cream hover:text-ink",
                    )}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5 text-ochre" strokeWidth={3} />
                    ) : (
                      <Home className="h-3.5 w-3.5 opacity-50" />
                    )}
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Move-in date */}
          <div className="border-t border-line pt-6">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-end">
              <Field
                label="Move-in date"
                htmlFor="move-in"
                error={errors.moveInDate}
                hint={values.moveInDate ? `Target move-in: ${values.moveInDate}` : "Leave blank if you're flexible."}
              >
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="move-in"
                    name="moveInDate"
                    type="date"
                    min={today}
                    value={values.moveInDate ?? ""}
                    onChange={(e) => update("moveInDate", e.target.value || null)}
                    className="pl-10"
                    invalid={Boolean(errors.moveInDate)}
                  />
                </div>
              </Field>
              {values.moveInDate ? (
                <div className="pb-1">
                  <button
                    type="button"
                    onClick={() => update("moveInDate", null)}
                    className="text-[13px] font-semibold text-moss underline decoration-ochre/60 decoration-2 underline-offset-4 transition hover:text-forest"
                  >
                    I&apos;m flexible — clear the date
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 4 — Mandatory criteria */}
      <SectionCard
        step={4}
        title="Mandatory criteria"
        description="Hard requirements that listings must meet. RentLens never silently relaxes these — if something is missing from a listing it stays visible as an open question."
        tone="forest"
        badge={
          <Badge tone="forest">
            <Lock className="h-3 w-3 text-ochre" /> Never relaxed
          </Badge>
        }
        error={errors.requiredAmenities ?? errors.dealbreakers}
      >
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Check className="h-4 w-4 text-moss" strokeWidth={3} /> Must-have amenities
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  Only select what you genuinely can&apos;t compromise on.
                </p>
              </div>
              {values.requiredAmenities.length > 0 ? (
                <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-cream">
                  {values.requiredAmenities.length} required
                </span>
              ) : null}
            </div>
            <AmenityPicker selected={values.requiredAmenities} onToggle={toggleRequired} tone="forest" />
          </div>

          <div className="border-t border-line pt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Ban className="h-4 w-4 text-clay" /> Dealbreakers
                </p>
                <p className="mt-0.5 text-[13px] text-muted">
                  Things to rule out. Concerns like maintenance or water complaints become checks in due diligence
                  later.
                </p>
              </div>
              {values.dealbreakers.length > 0 ? (
                <span className="rounded-full bg-clay-soft px-2.5 py-1 text-[11px] font-bold text-clay">
                  {values.dealbreakers.length} dealbreaker{values.dealbreakers.length === 1 ? "" : "s"}
                </span>
              ) : null}
            </div>
            <DealbreakersEditor selected={values.dealbreakers} onChange={handleDealbreakersChange} />
          </div>
        </div>
      </SectionCard>

      {/* 5 — Preferences */}
      <SectionCard
        step={5}
        title="Preferences"
        description="Nice-to-haves used to rank listings that already pass your mandatory criteria. They never override a must-have."
        tone="amber"
        badge={
          <Badge tone="amber">
            <Sparkles className="h-3 w-3" /> Ranking only
          </Badge>
        }
        error={errors.preferredAmenities}
      >
        <AmenityPicker
          selected={values.preferredAmenities}
          onToggle={togglePreferred}
          tone="amber"
          lockedCodes={values.requiredAmenities}
          lockedHint="Already a mandatory requirement — remove it there first if you want it as a preference"
        />
      </SectionCard>

      {/* Sticky actions */}
      <div className="sticky bottom-3 z-20 flex flex-col-reverse gap-3 rounded-2xl border border-line bg-surface/95 p-3.5 shadow-pop backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs leading-relaxed text-muted">
          <p className="font-semibold text-ink">
            {values.areas.length === 0
              ? "Add at least one search area"
              : values.budgetMaxZar == null
                ? "Set a maximum monthly budget"
                : `${values.areas.length} area${values.areas.length === 1 ? "" : "s"} · ${formatZar(values.budgetMaxZar)}/m · ${mandatoryCount} mandatory · ${values.preferredAmenities.length} preference${values.preferredAmenities.length === 1 ? "" : "s"}`}
          </p>
          <p>
            {validInput
              ? "Everything looks good — ready to save."
              : "You can save once the highlighted fields are complete."}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          {onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" loading={submitting} disabled={submitting}>
            {submitLabel ?? (mode === "create" ? "Save search profile" : "Save changes")}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </form>
  );
}
