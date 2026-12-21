"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Building2,
  CircleDot,
  Globe2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Plus,
  Search,
  TreePine,
  X,
} from "lucide-react";
import {
  SA_PROVINCES,
  areaFromCandidate,
  areaKey,
  candidateFromSelection,
  formatAreaKind,
  mapAreaFromPoint,
  provinceName,
  searchLocations,
  type DraftArea,
  type LocationCandidate,
  type SaProvinceCode,
} from "@rentlens/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { MapFocus, MapPoint } from "./map-picker";

const MapPicker = dynamic(() => import("./map-picker"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[330px] w-full place-items-center rounded-2xl border border-line bg-mist text-sm text-muted">
      Loading map…
    </div>
  ),
});

function AreaIcon({ kind }: { kind: DraftArea["kind"] }) {
  switch (kind) {
    case "province":
      return <Globe2 className="h-4 w-4" />;
    case "municipality":
      return <Building2 className="h-4 w-4" />;
    case "city":
    case "town":
      return <MapPin className="h-4 w-4" />;
    case "suburb":
      return <TreePine className="h-4 w-4" />;
    case "map_area":
      return <CircleDot className="h-4 w-4" />;
  }
}

export function AreasEditor({
  areas,
  onChange,
  error,
}: {
  areas: DraftArea[];
  onChange: (areas: DraftArea[]) => void;
  error?: string | null;
}) {
  const [tab, setTab] = useState<"browse" | "map">("browse");
  const [quickQuery, setQuickQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  // Cascading picker state
  const [provinceCode, setProvinceCode] = useState<SaProvinceCode | "">("");
  const [municipalityId, setMunicipalityId] = useState("");
  const [townId, setTownId] = useState("");
  const [suburbId, setSuburbId] = useState("");

  // Map state
  const [mapPoint, setMapPoint] = useState<MapPoint | null>(null);
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null);
  const [mapQuery, setMapQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState(10);

  const province = useMemo(() => SA_PROVINCES.find((p) => p.code === provinceCode) ?? null, [provinceCode]);
  const municipality = useMemo(
    () => province?.municipalities.find((m) => m.id === municipalityId) ?? null,
    [province, municipalityId],
  );
  const town = useMemo(() => municipality?.towns.find((t) => t.id === townId) ?? null, [municipality, townId]);

  const quickResults = useMemo<LocationCandidate[]>(
    () => (quickQuery.trim().length >= 2 ? searchLocations(quickQuery, { limit: 6 }) : []),
    [quickQuery],
  );
  const mapResults = useMemo<LocationCandidate[]>(
    () => (mapQuery.trim().length >= 2 ? searchLocations(mapQuery, { limit: 5 }) : []),
    [mapQuery],
  );

  const existingKeys = useMemo(() => new Set(areas.map((a) => areaKey(a))), [areas]);

  const mapPreview = useMemo<DraftArea | null>(() => {
    if (!mapPoint) return null;
    return mapAreaFromPoint(mapPoint.latitude, mapPoint.longitude, radiusKm);
  }, [mapPoint, radiusKm]);

  function addArea(area: DraftArea) {
    if (existingKeys.has(areaKey(area))) {
      setNotice(`"${area.label}" is already in your search areas.`);
      return;
    }
    setNotice(null);
    onChange([...areas, area]);
  }

  function addCandidate(candidate: LocationCandidate) {
    addArea(areaFromCandidate(candidate));
  }

  function removeArea(index: number) {
    setNotice(null);
    onChange(areas.filter((_, i) => i !== index));
  }

  function handleAddFromBrowse() {
    if (!provinceCode) {
      setNotice("Choose a province first — or search for a town or suburb above.");
      return;
    }
    const candidate = candidateFromSelection({
      provinceCode,
      municipalityId: municipalityId || null,
      townId: townId || null,
      suburbId: suburbId || null,
    });
    if (!candidate) {
      setNotice("We couldn't find that location. Try a different combination.");
      return;
    }
    addCandidate(candidate);
  }

  function handleMapPick(point: MapPoint) {
    setMapPoint(point);
    setMapQuery("");
  }

  function handleAddMapArea() {
    if (!mapPreview) {
      setNotice("Click on the map (or jump to a place) to drop a pin first.");
      return;
    }
    addArea(mapPreview);
  }

  return (
    <div className="space-y-5">
      {/* Selected areas */}
      {areas.length > 0 ? (
        <ul className="flex flex-wrap flex-col gap-2 sm:flex-row sm:flex-wrap" aria-label="Selected search areas">
          {areas.map((area, index) => {
            const unresolved = area.kind !== "map_area" && !area.provinceCode;
            return (
              <li
                key={`${areaKey(area)}-${index}`}
                className={cn(
                  "group inline-flex max-w-full items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm shadow-card transition sm:max-w-md",
                  unresolved ? "border-danger/30 bg-danger-soft" : "border-line bg-surface hover:border-moss/40",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg",
                    unresolved ? "bg-danger/10 text-danger" : "bg-sage text-forest",
                  )}
                >
                  {unresolved ? <AlertTriangle className="h-3.5 w-3.5" /> : <AreaIcon kind={area.kind} />}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold leading-snug text-ink">{area.label}</span>
                    <span className="rounded-full bg-forest/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      {formatAreaKind(area.kind)}
                    </span>
                  </span>
                  {unresolved ? (
                    <span className="mt-1 block text-xs font-medium leading-snug text-danger">
                      We couldn&apos;t match this to a province. Remove it and add the place from the list below.
                    </span>
                  ) : area.kind === "map_area" && area.provinceCode ? (
                    <span className="mt-1 block text-xs text-muted">
                      {provinceName(area.provinceCode)} · {area.radiusKm} km radius
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={() => removeArea(index)}
                  className="ml-1 rounded-full p-1.5 text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label={`Remove ${area.label}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-line-strong bg-cream/60 px-4 py-5 text-center">
          <p className="text-sm font-semibold text-ink-soft">No search areas yet</p>
          <p className="mt-1 text-[13px] text-muted">
            Add at least one province, municipality, town, suburb — or a radius on the map.
          </p>
        </div>
      )}

      {/* Add area panel */}
      <div className="rounded-2xl border border-line bg-cream/70 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex rounded-full border border-line bg-surface p-1 shadow-card"
            role="tablist"
            aria-label="Area search mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "browse"}
              onClick={() => setTab("browse")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition",
                tab === "browse" ? "bg-forest text-cream" : "text-ink-soft hover:text-forest",
              )}
            >
              <Search className="h-3.5 w-3.5" /> Search locations
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "map"}
              onClick={() => setTab("map")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition",
                tab === "map" ? "bg-forest text-cream" : "text-ink-soft hover:text-forest",
              )}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map radius
            </button>
          </div>
          <p className="text-xs text-muted">Nationwide · all 9 provinces</p>
        </div>

        {notice ? (
          <div
            className="mb-4 rounded-xl border border-amber-ink/15 bg-amber-soft px-3.5 py-2.5 text-[13px] font-medium text-amber-ink"
            role="status"
          >
            {notice}
          </div>
        ) : null}

        {tab === "browse" ? (
          <div className="space-y-4">
            {/* Quick search */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Quick search: Midrand, Rosebank, eThekwini, Garden Route…"
                className="pl-10"
                aria-label="Search South African locations"
              />
              {quickResults.length > 0 ? (
                <ul
                  className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
                  role="listbox"
                >
                  {quickResults.map((candidate) => {
                    const already = existingKeys.has(areaKey(areaFromCandidate(candidate)));
                    return (
                      <li key={`${candidate.kind}|${candidate.label}`}>
                        <button
                          type="button"
                          disabled={already}
                          onClick={() => {
                            addCandidate(candidate);
                            setQuickQuery("");
                          }}
                          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-mist disabled:cursor-default disabled:opacity-50"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">{candidate.name}</span>
                            <span className="block truncate text-xs text-muted">{candidate.label}</span>
                          </span>
                          <Badge tone={already ? "neutral" : "sage"}>
                            {already ? "Added" : formatAreaKind(candidate.kind)}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                or browse the hierarchy
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Province" htmlFor="area-province">
                <Select
                  id="area-province"
                  value={provinceCode}
                  onChange={(e) => {
                    setProvinceCode(e.target.value as SaProvinceCode | "");
                    setMunicipalityId("");
                    setTownId("");
                    setSuburbId("");
                  }}
                >
                  <option value="">All of South Africa</option>
                  {SA_PROVINCES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Municipality" htmlFor="area-municipality">
                <Select
                  id="area-municipality"
                  value={municipalityId}
                  disabled={!province}
                  onChange={(e) => {
                    setMunicipalityId(e.target.value);
                    setTownId("");
                    setSuburbId("");
                  }}
                >
                  <option value="">{province ? `Entire ${province.name}` : "Choose a province first"}</option>
                  {province?.municipalities.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.type === "metro" ? " (metro)" : ""}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="City or town" htmlFor="area-town">
                <Select
                  id="area-town"
                  value={townId}
                  disabled={!municipality}
                  onChange={(e) => {
                    setTownId(e.target.value);
                    setSuburbId("");
                  }}
                >
                  <option value="">
                    {municipality ? `Entire ${municipality.name}` : "Choose a municipality first"}
                  </option>
                  {municipality?.towns.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Suburb" htmlFor="area-suburb" optional>
                <Select
                  id="area-suburb"
                  value={suburbId}
                  disabled={!town}
                  onChange={(e) => setSuburbId(e.target.value)}
                >
                  <option value="">{town ? `Entire ${town.name}` : "Choose a town first"}</option>
                  {town?.suburbs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-relaxed text-muted">
                Leave the lower fields blank to search the whole province or municipality.
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddFromBrowse}>
                <Plus className="h-4 w-4" /> Add location
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
              <div className="space-y-3">
                <div className="relative">
                  <Navigation className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    value={mapQuery}
                    onChange={(e) => setMapQuery(e.target.value)}
                    placeholder="Jump to a place: Midrand, Sandton, Soweto…"
                    className="pl-10"
                    aria-label="Jump the map to a place"
                  />
                  {mapResults.length > 0 ? (
                    <ul
                      role="listbox"
                      aria-label="Map place results"
                      className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
                    >
                      {mapResults.map((candidate) => (
                        <li key={`${candidate.kind}|${candidate.label}`}>
                          <button
                            type="button"
                            onClick={() => {
                              const point = { latitude: candidate.latitude, longitude: candidate.longitude, radiusKm };
                              setMapPoint(point);
                              setMapFocus({
                                latitude: candidate.latitude,
                                longitude: candidate.longitude,
                                zoom: 11,
                                token: Date.now(),
                              });
                              setMapQuery("");
                            }}
                            className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-mist"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-ink">{candidate.name}</span>
                              <span className="block truncate text-xs text-muted">{candidate.label}</span>
                            </span>
                            <Badge tone="sage">{formatAreaKind(candidate.kind)}</Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="map-radius" className="text-sm font-semibold text-ink">
                      Radius
                    </label>
                    <span className="rounded-full bg-forest px-2.5 py-1 text-xs font-bold font-semibold text-cream">
                      {radiusKm} km
                    </span>
                  </div>
                  <input
                    id="map-radius"
                    type="range"
                    min={1}
                    max={50}
                    step={1}
                    value={radiusKm}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      setRadiusKm(value);
                      setMapPoint((p) => (p ? { ...p, radiusKm: value } : p));
                    }}
                    className="mt-3 w-full accent-[#123a2c]"
                  />
                  <div className="mt-1 flex justify-between text-[11px] font-medium text-muted">
                    <span>1 km</span>
                    <span>50 km</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-surface p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Area preview</p>
                  {mapPreview ? (
                    <>
                      <p className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold leading-snug text-ink">
                        <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-ochre" />
                        {mapPreview.label}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {mapPreview.provinceCode
                          ? provinceName(mapPreview.provinceCode)
                          : "Province will be matched from the pin"}
                        {mapPreview.city ? ` · near ${mapPreview.city}` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                      Search for a place or click the map to drop a pin. We&apos;ll name the area after the closest
                      town.
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={handleAddMapArea}
                  disabled={!mapPreview}
                >
                  <Plus className="h-4 w-4" /> Add map area
                </Button>
              </div>

              <MapPicker value={mapPoint} onChange={handleMapPick} focus={mapFocus} />
            </div>
          </div>
        )}
      </div>

      {error ? <p className="text-[13px] font-medium text-danger">{error}</p> : null}
    </div>
  );
}
