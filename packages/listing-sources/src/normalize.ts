import {
  AMENITIES,
  SA_PROVINCES,
  findBestLocation,
  normalizePlaceName,
  provinceName,
  searchLocations,
  type SaProvinceCode,
} from "@rentlens/shared";
import type { Furnishing, NormalizedLocation } from "./types.js";

function normalizeKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(value: string): string {
  return normalizeKey(value).replace(/\s+/g, "_");
}

const AMENITY_ALIASES: Record<string, string> = {
  "backup power": "backup_power",
  "back up power": "backup_power",
  inverter: "backup_power",
  "backup power inverter": "backup_power",
  pool: "pool",
  "swimming pool": "pool",
  "secure parking": "secure_parking",
  "covered parking": "secure_parking",
  "secure covered parking": "secure_parking",
  "parking bay": "parking",
  parking: "parking",
  garden: "private_garden",
  "private garden": "private_garden",
  "pet friendly": "pet_friendly",
  pets: "pet_friendly",
  "fibre ready": "fibre_ready",
  fibre: "fibre_ready",
  fiber: "fibre_ready",
  "uncapped wi fi": "uncapped_wifi",
  "uncapped wifi": "uncapped_wifi",
  wifi: "uncapped_wifi",
  "wi fi": "uncapped_wifi",
  "secure complex": "secure_complex",
  "access controlled complex": "secure_complex",
  "access control": "secure_complex",
  gym: "gym",
  aircon: "aircon",
  "air conditioning": "aircon",
  "washing machine": "washing_machine",
  "prepaid electricity": "prepaid_electricity",
  solar: "solar",
  "solar panels": "solar",
  "water tank": "water_tank",
  borehole: "borehole",
  furnished: "furnished",
  "semi furnished": "semi_furnished",
  unfurnished: "unfurnished",
  "sea views": "custom:sea_views",
  "sea view": "custom:sea_views",
  "burglar bars": "burglar_bars",
  carport: "carport",
  garage: "garage",
  braai: "braai_area",
  "braai area": "braai_area",
  fireplace: "fireplace",
  lift: "elevator",
  elevator: "elevator",
  study: "study",
  storage: "storage",
  laundry: "laundry",
  dishwasher: "dishwasher",
  "tumble dryer": "tumble_dryer",
  "gas stove": "gas_stove",
  heating: "heating",
  generator: "generator",
  cctv: "cctv",
  "armed response": "armed_response",
  "electric fencing": "electric_fencing",
  "on site security guard": "security_guard",
  "on site security": "security_guard",
  "visitor parking": "visitor_parking",
  "wheelchair accessible": "wheelchair_accessible",
  "domestic quarters": "domestic_quarters",
  balcony: "balcony",
  "shared garden": "shared_garden",
};

const AMENITY_LOOKUP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const amenity of AMENITIES) {
    map[normalizeKey(amenity.label)] = amenity.code;
    map[normalizeKey(amenity.code)] = amenity.code;
  }
  return { ...map, ...AMENITY_ALIASES };
})();

/** Map display labels/aliases to canonical amenity codes; unknown labels are preserved as custom:<slug>. */
export function normalizeAmenityLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const label = raw.trim();
    if (!label) continue;
    const key = normalizeKey(label);
    const code = AMENITY_LOOKUP[key] ?? `custom:${slugify(label)}`;
    if (seen.has(code)) continue;
    seen.add(code);
    out.push(code);
  }
  return out;
}

const PROVINCE_CODE_SET = new Set<string>(SA_PROVINCES.map((province) => province.code));
const PROVINCE_NAME_KEYS = SA_PROVINCES.map((province) => ({ code: province.code, key: normalizeKey(province.name) }));

export function coerceProvinceCode(value: string | null | undefined): SaProvinceCode | null {
  if (!value) return null;
  const upper = value.trim().toUpperCase();
  if (PROVINCE_CODE_SET.has(upper)) return upper as SaProvinceCode;
  return extractProvinceHint(value);
}

export function extractProvinceHint(text: string | null | undefined): SaProvinceCode | null {
  if (!text) return null;
  const normalized = normalizeKey(text);
  if (!normalized) return null;
  for (const province of PROVINCE_NAME_KEYS) {
    if (normalized === province.key || normalized.includes(province.key)) return province.code;
  }
  const words = normalized.split(" ");
  for (const province of SA_PROVINCES) {
    if (words.includes(province.code.toLowerCase())) return province.code;
  }
  return null;
}

const PROVINCE_HASHTAG_HINTS: Record<string, SaProvinceCode> = {
  gauteng: "GP",
  gp: "GP",
  joburg: "GP",
  johannesburg: "GP",
  pretoria: "GP",
  tshwane: "GP",
  midrand: "GP",
  sandton: "GP",
  soweto: "GP",
  rosebank: "GP",
  hatfield: "GP",
  kzn: "KZN",
  kwazulunatal: "KZN",
  durban: "KZN",
  durbanorth: "KZN",
  umhlanga: "KZN",
  capetown: "WC",
  westerncape: "WC",
  claremont: "WC",
  observatory: "WC",
  easterncape: "EC",
  "free state": "FS",
  freestate: "FS",
  limpopo: "LP",
  mpumalanga: "MP",
  northwest: "NW",
  northerncape: "NC",
};

export interface LocationInput {
  provinceCode?: string | null;
  province?: string | null;
  municipality?: string | null;
  city?: string | null;
  suburb?: string | null;
  place?: string | null;
  streetAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

function validCoordinate(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Resolve a raw location into the canonical South African hierarchy. Uses the
 * shared location dataset to disambiguate names (e.g. Rosebank GP vs WC),
 * fill missing municipality/city fields and provide coordinates, while keeping
 * supplied coordinates and street addresses when present.
 */
export function resolveNormalizedLocation(input: LocationInput): NormalizedLocation {
  const notes: string[] = [];
  const provinceCode = coerceProvinceCode(input.provinceCode) ?? extractProvinceHint(input.province ?? null);
  const streetAddress = input.streetAddress?.trim() || null;
  const suppliedLat = validCoordinate(input.latitude);
  const suppliedLng = validCoordinate(input.longitude);

  const candidates = [input.suburb, input.place, input.city, input.municipality]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));

  let match = null as ReturnType<typeof findBestLocation>;
  for (const query of candidates) {
    match = findBestLocation(query, {
      provinceCode,
      preferKind: input.suburb || input.place ? "suburb" : null,
    });
    if (match) break;
  }

  if (match) {
    if (!provinceCode) {
      const firstQuery = candidates[0];
      const sameName = searchLocations(firstQuery, { limit: 10 }).filter(
        (candidate) => normalizePlaceName(candidate.name) === normalizePlaceName(firstQuery),
      );
      const provinceCodes = [...new Set(sameName.map((candidate) => candidate.provinceCode))];
      if (provinceCodes.length > 1) {
        notes.push(
          `Place name "${firstQuery}" is ambiguous across ${provinceCodes.join(", ")}; resolved to ${match.provinceName}.`,
        );
      }
    }
    const resolvedProvinceCode = provinceCode ?? match.provinceCode;
    const city = match.townLabel ?? match.townName ?? input.city?.trim() ?? null;
    const rawSuburb = input.suburb?.trim() || null;
    const suburb =
      match.kind === "suburb"
        ? match.suburbName
        : rawSuburb && normalizePlaceName(rawSuburb) !== normalizePlaceName(match.name)
          ? rawSuburb
          : null;
    const resolution: NormalizedLocation["resolution"] = streetAddress ? "exact" : "approximate";
    if (!streetAddress) {
      notes.push("No street address supplied; location resolved to the suburb/town centroid.");
    }
    return {
      provinceCode: resolvedProvinceCode,
      province: provinceName(resolvedProvinceCode) || match.provinceName,
      municipality: input.municipality?.trim() || match.municipalityName || null,
      city,
      suburb,
      streetAddress,
      latitude: suppliedLat ?? match.latitude,
      longitude: suppliedLng ?? match.longitude,
      resolution,
      notes,
    };
  }

  const province = provinceCode ? provinceName(provinceCode) : input.province?.trim() || null;
  if (suppliedLat !== null && suppliedLng !== null) {
    notes.push("Could not match the place name to the South African location dataset; using supplied coordinates.");
    return {
      provinceCode,
      province,
      municipality: input.municipality?.trim() || null,
      city: input.city?.trim() || input.place?.trim() || null,
      suburb: input.suburb?.trim() || null,
      streetAddress,
      latitude: suppliedLat,
      longitude: suppliedLng,
      resolution: "approximate",
      notes,
    };
  }
  notes.push("Could not match the location to the South African location dataset.");
  return {
    provinceCode,
    province,
    municipality: input.municipality?.trim() || null,
    city: input.city?.trim() || input.place?.trim() || null,
    suburb: input.suburb?.trim() || null,
    streetAddress,
    latitude: null,
    longitude: null,
    resolution: "unresolved",
    notes,
  };
}

/** Parse a ZAR amount from text such as "R11 500 p/m", "R7,900" or "R11.5k". */
export function parsePriceText(text: string): number | null {
  const match = /\bR\s*([0-9][0-9\s,]*(?:\.\d+)?)\s*(k)?\b/i.exec(text);
  if (!match?.[1]) return null;
  const raw = match[1].replace(/\s/g, "").replace(/,/g, "");
  const value = Number(raw) * (match[2] ? 1000 : 1);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value);
}

export interface ParsedVideoFacts {
  bedrooms: number | null;
  bathrooms: number | null;
  sizeSqm: number | null;
}

export function parseVideoFacts(text: string): ParsedVideoFacts {
  const bedroomMatch = /(\d+)\s*(?:bed|bedroom)/i.exec(text);
  const studio = /\bstudio\b/i.test(text);
  const bathroomMatch = /(\d+(?:\.\d+)?)\s*bath/i.exec(text);
  const sizeMatch = /(\d+(?:\.\d+)?)\s*(?:m²|m2|sqm|sq\.?\s*m)/i.exec(text);
  return {
    bedrooms: bedroomMatch ? Number(bedroomMatch[1]) : studio ? 0 : null,
    bathrooms: bathroomMatch ? Number(bathroomMatch[1]) : null,
    sizeSqm: sizeMatch ? Number(sizeMatch[1]) : null,
  };
}

export function inferPropertyType(text: string): string {
  const normalized = normalizeKey(text);
  if (normalized.includes("granny flat")) return "granny_flat";
  if (normalized.includes("townhouse")) return "townhouse";
  if (normalized.includes("cottage")) return "cottage";
  if (normalized.includes("penthouse")) return "penthouse";
  if (normalized.includes("duplex")) return "duplex";
  if (normalized.includes("cluster")) return "cluster";
  if (normalized.includes("studio")) return "studio";
  if (normalized.includes("house")) return "house";
  return "apartment";
}

export function parseVideoFeatures(text: string): string[] {
  const labels = text
    .split(/[·•|,]/)
    .map((part) => part.trim())
    .filter(Boolean);
  return normalizeAmenityLabels(labels);
}

export function furnishingFromAmenities(amenities: string[]): Furnishing | null {
  if (amenities.includes("furnished")) return "furnished";
  if (amenities.includes("semi_furnished")) return "semi_furnished";
  if (amenities.includes("unfurnished")) return "unfurnished";
  return null;
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function isoDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export interface ParsedAvailability {
  availableFrom: string | null;
  note: string | null;
}

/** Parse "Available 1 Feb 2027" / "Available immediately" relative to a reference date. */
export function parseAvailabilityText(text: string, now: Date = new Date()): ParsedAvailability {
  const match = /available\s+(?:from\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)(?:\s+(\d{4}))?/i.exec(text);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS[match[2].toLowerCase()];
    if (month) {
      let year = match[3] ? Number(match[3]) : now.getUTCFullYear();
      if (!match[3]) {
        const candidate = isoDate(year, month, day);
        const today = isoDate(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
        if (candidate && today && candidate < today) year += 1;
      }
      const parsed = isoDate(year, month, day);
      if (parsed) return { availableFrom: parsed, note: null };
    }
  }
  if (/available\s+(?:now|immediately)/i.test(text)) {
    return { availableFrom: null, note: "Source says 'available now'; no explicit move-in date was supplied." };
  }
  return { availableFrom: null, note: null };
}

export function inferProvinceFromHashtags(hashtags: string[]): SaProvinceCode | null {
  for (const tag of hashtags) {
    const key = normalizeKey(tag).replace(/\s+/g, "");
    const code = PROVINCE_HASHTAG_HINTS[key];
    if (code) return code;
  }
  return null;
}

/** Resolve the location overlay line from a video (e.g. "ROSEBANK, JOHANNESBURG"). */
export function resolveVideoLocation(locationText: string, hashtags: string[]): NormalizedLocation {
  const segments = locationText
    .split(/[,·|]/)
    .map((part) => part.trim())
    .filter(Boolean);
  const place = segments[0] ?? locationText.trim();
  const second = segments[1] ?? null;
  const provinceFromText = extractProvinceHint(locationText) ?? (second ? extractProvinceHint(second) : null);
  const provinceCode = provinceFromText ?? inferProvinceFromHashtags(hashtags);
  const cityHint = second && !extractProvinceHint(second) ? second : null;
  return resolveNormalizedLocation({
    place,
    city: cityHint,
    provinceCode,
    streetAddress: null,
    latitude: null,
    longitude: null,
  });
}

export { normalizeKey };
