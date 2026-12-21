import {
  SA_PROVINCES,
  type SaMunicipality,
  type SaProvince,
  type SaProvinceCode,
  type SaSuburb,
  type SaTown,
} from "./data/sa-locations.js";

export { SA_PROVINCES };
export type { SaMunicipality, SaProvince, SaProvinceCode, SaSuburb, SaTown };

export const SA_PROVINCE_CODES = [
  "EC",
  "FS",
  "GP",
  "KZN",
  "LP",
  "MP",
  "NC",
  "NW",
  "WC",
] as const satisfies readonly SaProvinceCode[];

export type AreaKind = "province" | "municipality" | "city" | "town" | "suburb" | "map_area";

export interface DraftArea {
  kind: AreaKind;
  label: string;
  provinceCode: SaProvinceCode | null;
  municipality: string | null;
  city: string | null;
  suburb: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
}

export interface LocationCandidate {
  kind: "province" | "municipality" | "city" | "town" | "suburb";
  name: string;
  /** Human readable path, e.g. "Rosebank, Johannesburg, Gauteng" */
  label: string;
  provinceCode: SaProvinceCode;
  provinceName: string;
  municipalityName: string | null;
  townName: string | null;
  townLabel: string | null;
  townKind: "city" | "town" | null;
  suburbName: string | null;
  latitude: number;
  longitude: number;
}

export function getProvince(code: SaProvinceCode): SaProvince {
  const province = SA_PROVINCES.find((p) => p.code === code);
  if (!province) throw new Error(`Unknown province code: ${code}`);
  return province;
}

export function provinceName(code: SaProvinceCode | null | undefined): string {
  if (!code) return "";
  return SA_PROVINCES.find((p) => p.code === code)?.name ?? code;
}

export function normalizePlaceName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(city of|metro|metropolitan|municipality|local)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Common shorthands and former names people (and LLMs) use. */
const ALIASES: Record<string, string[]> = {
  joburg: ["johannesburg"],
  jozi: ["johannesburg"],
  jhb: ["johannesburg"],
  jbg: ["johannesburg"],
  cpt: ["cape town"],
  "cape town cbd": ["cape town"],
  pta: ["pretoria"],
  ptown: ["pretoria"],
  tshwane: ["pretoria", "tshwane"],
  "port elizabeth": ["gqeberha"],
  pe: ["gqeberha"],
  nelspruit: ["mbombela", "nelspruit"],
  pietersburg: ["polokwane"],
  durbs: ["durban"],
  pmb: ["pietermaritzburg"],
  "richards bay": ["richards bay"],
  "kempton park": ["kempton park"],
  krugersdorp: ["krugersdorp"],
  vereeniging: ["vereeniging"],
  vanderbijlpark: ["vanderbijlpark"],
  potchefstroom: ["potchefstroom"],
  welkom: ["welkom"],
  newcastle: ["newcastle"],
  kimberley: ["kimberley"],
  upington: ["upington"],
  george: ["george"],
  knysna: ["knysna"],
  "mossel bay": ["mossel bay", "mosselbay"],
  stellenbosch: ["stellenbosch"],
  paarl: ["paarl"],
  "somerset west": ["somerset west"],
  hermanus: ["hermanus"],
  worcester: ["worcester"],
  oudtshoorn: ["oudtshoorn"],
  mahikeng: ["mahikeng", "mafikeng"],
  mafikeng: ["mahikeng", "mafikeng"],
  mbombela: ["mbombela", "nelspruit"],
  gqeberha: ["gqeberha"],
};

interface IndexedLocation extends LocationCandidate {
  normName: string;
  normAliases: string[];
}

let cachedIndex: IndexedLocation[] | null = null;

function buildIndex(): IndexedLocation[] {
  const entries: IndexedLocation[] = [];
  const aliasKeys = (name: string): string[] => {
    const norm = normalizePlaceName(name);
    const out = new Set<string>();
    for (const [alias, targets] of Object.entries(ALIASES)) {
      if (targets.some((t) => normalizePlaceName(t) === norm)) out.add(normalizePlaceName(alias));
    }
    return [...out];
  };

  for (const province of SA_PROVINCES) {
    entries.push({
      kind: "province",
      name: province.name,
      label: province.name,
      provinceCode: province.code,
      provinceName: province.name,
      municipalityName: null,
      townName: null,
      townLabel: null,
      townKind: null,
      suburbName: null,
      latitude: province.latitude,
      longitude: province.longitude,
      normName: normalizePlaceName(province.name),
      normAliases: aliasKeys(province.name),
    });
    for (const muni of province.municipalities) {
      entries.push({
        kind: "municipality",
        name: muni.name,
        label: `${muni.name}, ${province.name}`,
        provinceCode: province.code,
        provinceName: province.name,
        municipalityName: muni.name,
        townName: null,
        townLabel: null,
        townKind: null,
        suburbName: null,
        latitude: muni.latitude ?? province.latitude,
        longitude: muni.longitude ?? province.longitude,
        normName: normalizePlaceName(muni.name),
        normAliases: aliasKeys(muni.name),
      });
      for (const town of muni.towns) {
        entries.push({
          kind: town.kind,
          name: town.name,
          label: `${town.label}, ${province.name}`,
          provinceCode: province.code,
          provinceName: province.name,
          municipalityName: muni.name,
          townName: town.name,
          townLabel: town.label,
          townKind: town.kind,
          suburbName: null,
          latitude: town.latitude,
          longitude: town.longitude,
          normName: normalizePlaceName(town.name),
          normAliases: [
            ...new Set([
              ...aliasKeys(town.name),
              ...(town.label !== town.name ? [normalizePlaceName(town.label)] : []),
            ]),
          ],
        });
        for (const suburb of town.suburbs) {
          entries.push({
            kind: "suburb",
            name: suburb.name,
            label: `${suburb.name}, ${town.name}, ${province.name}`,
            provinceCode: province.code,
            provinceName: province.name,
            municipalityName: muni.name,
            townName: town.name,
            townLabel: town.label,
            townKind: town.kind,
            suburbName: suburb.name,
            latitude: suburb.latitude,
            longitude: suburb.longitude,
            normName: normalizePlaceName(suburb.name),
            normAliases: aliasKeys(suburb.name),
          });
        }
      }
    }
  }
  return entries;
}

function getIndex(): IndexedLocation[] {
  if (!cachedIndex) cachedIndex = buildIndex();
  return cachedIndex;
}

const KIND_PRIORITY: Record<LocationCandidate["kind"], number> = {
  city: 6,
  town: 5,
  suburb: 4,
  municipality: 3,
  province: 2,
};

function scoreEntry(entry: IndexedLocation, q: string, aliasTargets: string[]): number {
  let score = 0;
  const names = [entry.normName, ...entry.normAliases];
  for (const name of names) {
    if (!name) continue;
    if (name === q) score = Math.max(score, 100);
    else if (q.length >= 3 && name.startsWith(q)) score = Math.max(score, 76);
    else if (q.length >= 3 && name.includes(q)) score = Math.max(score, 56);
    else if (name.length >= 4 && q.includes(name)) score = Math.max(score, 60);
  }
  for (const target of aliasTargets) {
    if (entry.normName === target) score = Math.max(score, 98);
  }
  return score;
}

export function searchLocations(
  query: string,
  options: { provinceCode?: SaProvinceCode | null; limit?: number } = {},
): LocationCandidate[] {
  const q = normalizePlaceName(query);
  if (!q) return [];
  const aliasTargets = (ALIASES[q] ?? []).map(normalizePlaceName);
  const limit = options.limit ?? 8;
  const scored: { entry: IndexedLocation; score: number }[] = [];
  for (const entry of getIndex()) {
    if (options.provinceCode && entry.provinceCode !== options.provinceCode) continue;
    const score = scoreEntry(entry, q, aliasTargets);
    if (score > 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const kp = KIND_PRIORITY[b.entry.kind] - KIND_PRIORITY[a.entry.kind];
    if (kp !== 0) return kp;
    return a.entry.label.localeCompare(b.entry.label);
  });
  // De-duplicate identical kind + label (aliases can cause repeats)
  const seen = new Set<string>();
  const out: LocationCandidate[] = [];
  for (const { entry } of scored) {
    const key = `${entry.kind}|${entry.label}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const { normName: _n, normAliases: _a, ...candidate } = entry;
    out.push(candidate);
    if (out.length >= limit) break;
  }
  return out;
}

export function findBestLocation(
  query: string,
  options: { provinceCode?: SaProvinceCode | null; preferKind?: LocationCandidate["kind"] | null } = {},
): LocationCandidate | null {
  const results = searchLocations(query, { provinceCode: options.provinceCode, limit: 12 });
  if (results.length === 0) return null;
  if (options.preferKind) {
    const exact = results.find((r) => r.kind === options.preferKind);
    if (exact) return exact;
  }
  return results[0];
}

/** Convert a location picker selection into a search area. */
export function areaFromCandidate(candidate: LocationCandidate): DraftArea {
  switch (candidate.kind) {
    case "province":
      return {
        kind: "province",
        label: candidate.provinceName,
        provinceCode: candidate.provinceCode,
        municipality: null,
        city: null,
        suburb: null,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        radiusKm: null,
      };
    case "municipality":
      return {
        kind: "municipality",
        label: `${candidate.municipalityName}, ${candidate.provinceName}`,
        provinceCode: candidate.provinceCode,
        municipality: candidate.municipalityName,
        city: null,
        suburb: null,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        radiusKm: null,
      };
    case "city":
    case "town":
      return {
        kind: candidate.kind,
        label: `${candidate.townLabel ?? candidate.name}, ${candidate.provinceName}`,
        provinceCode: candidate.provinceCode,
        municipality: candidate.municipalityName,
        city: candidate.townLabel ?? candidate.name,
        suburb: null,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        radiusKm: null,
      };
    case "suburb":
      return {
        kind: "suburb",
        label: `${candidate.suburbName}, ${candidate.townName}, ${candidate.provinceName}`,
        provinceCode: candidate.provinceCode,
        municipality: candidate.municipalityName,
        city: candidate.townLabel ?? candidate.townName,
        suburb: candidate.suburbName,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        radiusKm: null,
      };
  }
}

export interface LlmAreaInput {
  kind?: string | null;
  label?: string | null;
  province?: string | null;
  municipality?: string | null;
  city?: string | null;
  town?: string | null;
  suburb?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  radiusKm?: number | null;
}

const LLM_KIND_MAP: Record<string, LocationCandidate["kind"]> = {
  province: "province",
  municipality: "municipality",
  metro: "municipality",
  city: "city",
  town: "town",
  suburb: "suburb",
};

/**
 * Resolve an area emitted by the LLM against the canonical South African location
 * dataset. Unresolved places are returned as incomplete draft areas (provinceCode
 * null) so the user can confirm or correct them before saving.
 */
export function resolveLlmArea(raw: LlmAreaInput): DraftArea {
  const text = (v: string | null | undefined) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const requestedKind = text(raw.kind)?.toLowerCase() ?? "";
  const provinceHint = text(raw.province);
  const provinceMatch = provinceHint ? findBestLocation(provinceHint, { preferKind: "province" }) : null;
  const provinceCode =
    provinceMatch && provinceMatch.kind === "province"
      ? provinceMatch.provinceCode
      : (SA_PROVINCES.find((p) => normalizePlaceName(p.name) === normalizePlaceName(provinceHint ?? ""))?.code ?? null);

  if (requestedKind === "map_area" || requestedKind === "map" || requestedKind === "radius") {
    const radius = Math.min(100, Math.max(1, Math.round(Number(raw.radiusKm) || 10)));
    const labelText = text(raw.label);
    // "Within 10 km of Midrand" is the most reliable description of the centre when present.
    const labelCentre = labelText?.match(/^within\s+\d+(?:\.\d+)?\s*km\s+of\s+(.+)$/i)?.[1]?.trim() ?? null;
    const centreQuery =
      labelCentre ??
      text(raw.suburb) ??
      text(raw.city) ??
      text(raw.town) ??
      labelText ??
      text(raw.municipality) ??
      text(raw.province);
    const centre = centreQuery ? findBestLocation(centreQuery, { provinceCode }) : null;
    // Prefer canonical dataset coordinates over the model's own estimate.
    const lat =
      centre?.latitude ?? (typeof raw.latitude === "number" && Number.isFinite(raw.latitude) ? raw.latitude : null);
    const lng =
      centre?.longitude ?? (typeof raw.longitude === "number" && Number.isFinite(raw.longitude) ? raw.longitude : null);
    const centreName = centre ? centre.name : (centreQuery ?? text(raw.label) ?? "map point");
    return {
      kind: "map_area",
      label: `Within ${radius} km of ${centreName}`,
      provinceCode: centre?.provinceCode ?? provinceCode ?? null,
      municipality: centre?.municipalityName ?? text(raw.municipality),
      city: centre?.townLabel ?? text(raw.city) ?? text(raw.town),
      suburb: centre?.suburbName ?? text(raw.suburb),
      latitude: lat,
      longitude: lng,
      radiusKm: radius,
    };
  }

  // Prefer the most specific place name; the label is usually more specific than
  // the parent municipality, so it comes before municipality/province.
  const query =
    text(raw.suburb) ??
    text(raw.city) ??
    text(raw.town) ??
    text(raw.label) ??
    text(raw.municipality) ??
    text(raw.province);
  const preferKind = LLM_KIND_MAP[requestedKind] ?? null;
  let match = query ? findBestLocation(query, { provinceCode, preferKind }) : null;
  if (!match && query && provinceCode) match = findBestLocation(query, { preferKind });

  if (match) {
    const area = areaFromCandidate(match);
    // Respect an explicitly requested coarser kind (e.g. "Gauteng" rather than a town)
    if (preferKind === "province" && match.kind !== "province" && provinceCode) {
      const prov = getProvince(provinceCode);
      return areaFromCandidate({
        kind: "province",
        name: prov.name,
        label: prov.name,
        provinceCode: prov.code,
        provinceName: prov.name,
        municipalityName: null,
        townName: null,
        townLabel: null,
        townKind: null,
        suburbName: null,
        latitude: prov.latitude,
        longitude: prov.longitude,
      });
    }
    if (preferKind === "municipality" && match.kind !== "municipality" && provinceCode) {
      const prov = getProvince(provinceCode);
      const muniName = text(raw.municipality) ?? match.municipalityName;
      const muni = prov.municipalities.find((m) => normalizePlaceName(m.name) === normalizePlaceName(muniName ?? ""));
      if (muni) {
        return areaFromCandidate({
          kind: "municipality",
          name: muni.name,
          label: `${muni.name}, ${prov.name}`,
          provinceCode: prov.code,
          provinceName: prov.name,
          municipalityName: muni.name,
          townName: null,
          townLabel: null,
          townKind: null,
          suburbName: null,
          latitude: muni.latitude ?? prov.latitude,
          longitude: muni.longitude ?? prov.longitude,
        });
      }
    }
    return area;
  }

  const fallbackKind: AreaKind =
    requestedKind === "province" ||
    requestedKind === "municipality" ||
    requestedKind === "city" ||
    requestedKind === "town" ||
    requestedKind === "suburb"
      ? requestedKind
      : "town";
  return {
    kind: fallbackKind,
    label: text(raw.label) ?? query ?? "Unresolved area",
    provinceCode: provinceCode ?? null,
    municipality: text(raw.municipality),
    city: text(raw.city) ?? text(raw.town),
    suburb: text(raw.suburb),
    latitude: null,
    longitude: null,
    radiusKm: null,
  };
}

/** Build a candidate from the cascading Province → Municipality → Town → Suburb picker. */
export function candidateFromSelection(selection: {
  provinceCode: SaProvinceCode;
  municipalityId?: string | null;
  townId?: string | null;
  suburbId?: string | null;
}): LocationCandidate | null {
  const province = SA_PROVINCES.find((p) => p.code === selection.provinceCode);
  if (!province) return null;
  const base = {
    provinceCode: province.code,
    provinceName: province.name,
    municipalityName: null as string | null,
    townName: null as string | null,
    townLabel: null as string | null,
    townKind: null as "city" | "town" | null,
    suburbName: null as string | null,
  };
  if (!selection.municipalityId) {
    return {
      ...base,
      kind: "province",
      name: province.name,
      label: province.name,
      latitude: province.latitude,
      longitude: province.longitude,
    };
  }
  const muni = province.municipalities.find((m) => m.id === selection.municipalityId);
  if (!muni) return null;
  if (!selection.townId) {
    return {
      ...base,
      kind: "municipality",
      name: muni.name,
      label: `${muni.name}, ${province.name}`,
      municipalityName: muni.name,
      latitude: muni.latitude ?? province.latitude,
      longitude: muni.longitude ?? province.longitude,
    };
  }
  const town = muni.towns.find((t) => t.id === selection.townId);
  if (!town) return null;
  if (!selection.suburbId) {
    return {
      ...base,
      kind: town.kind,
      name: town.name,
      label: `${town.label}, ${province.name}`,
      municipalityName: muni.name,
      townName: town.name,
      townLabel: town.label,
      townKind: town.kind,
      latitude: town.latitude,
      longitude: town.longitude,
    };
  }
  const suburb = town.suburbs.find((s) => s.id === selection.suburbId);
  if (!suburb) return null;
  return {
    ...base,
    kind: "suburb",
    name: suburb.name,
    label: `${suburb.name}, ${town.name}, ${province.name}`,
    municipalityName: muni.name,
    townName: town.name,
    townLabel: town.label,
    townKind: town.kind,
    suburbName: suburb.name,
    latitude: suburb.latitude,
    longitude: suburb.longitude,
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Find the closest known South African place to a map point. */
export function findNearestPlace(
  lat: number,
  lng: number,
): { candidate: LocationCandidate; distanceKm: number } | null {
  let best: { entry: IndexedLocation; distanceKm: number } | null = null;
  for (const entry of getIndex()) {
    if (entry.kind === "province") continue;
    const distanceKm = haversineKm(lat, lng, entry.latitude, entry.longitude);
    if (!best || distanceKm < best.distanceKm) best = { entry, distanceKm };
  }
  if (!best) return null;
  const { normName: _n, normAliases: _a, ...candidate } = best.entry;
  return { candidate, distanceKm: best.distanceKm };
}

/** Build a map-radius search area from a clicked point, labelling it with the nearest known place. */
export function mapAreaFromPoint(lat: number, lng: number, radiusKm: number): DraftArea {
  const radius = Math.min(100, Math.max(1, Math.round(radiusKm)));
  const nearest = findNearestPlace(lat, lng);
  if (nearest && nearest.distanceKm <= 80) {
    const c = nearest.candidate;
    return {
      kind: "map_area",
      label: `Within ${radius} km of ${c.name}`,
      provinceCode: c.provinceCode,
      municipality: c.municipalityName,
      city: c.townLabel ?? c.townName,
      suburb: c.suburbName,
      latitude: Math.round(lat * 10000) / 10000,
      longitude: Math.round(lng * 10000) / 10000,
      radiusKm: radius,
    };
  }
  return {
    kind: "map_area",
    label: `Map area around ${lat.toFixed(2)}, ${lng.toFixed(2)}`,
    provinceCode: nearest?.candidate.provinceCode ?? null,
    municipality: null,
    city: null,
    suburb: null,
    latitude: Math.round(lat * 10000) / 10000,
    longitude: Math.round(lng * 10000) / 10000,
    radiusKm: radius,
  };
}

export function areaKey(area: Pick<DraftArea, "kind" | "label" | "latitude" | "longitude" | "radiusKm">): string {
  if (area.kind === "map_area") {
    return `map_area|${area.latitude?.toFixed(3)}|${area.longitude?.toFixed(3)}|${area.radiusKm}`;
  }
  return `${area.kind}|${normalizePlaceName(area.label)}`;
}
