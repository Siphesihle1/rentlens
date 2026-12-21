/**
 * Canonical catalogues shared by the web form, the LLM prompt and the API.
 * Codes are stable identifiers stored in the database; labels are UI copy.
 */

export const PROPERTY_TYPES = [
  { code: "apartment", label: "Apartment", hint: "Flat in a block or complex" },
  { code: "townhouse", label: "Townhouse", hint: "Double-storey or single in a complex" },
  { code: "house", label: "House", hint: "Free-standing home" },
  { code: "cluster", label: "Cluster home", hint: "In a gated cluster development" },
  { code: "duplex", label: "Duplex", hint: "Two units sharing a wall" },
  { code: "cottage", label: "Cottage", hint: "Usually on a larger property" },
  { code: "granny_flat", label: "Granny flat", hint: "Self-contained garden unit" },
  { code: "studio", label: "Studio / bachelor", hint: "Open-plan single room" },
  { code: "room", label: "Room / shared", hint: "Room in a shared home" },
  { code: "penthouse", label: "Penthouse", hint: "Top-floor apartment" },
  { code: "other", label: "Other", hint: "Anything else" },
] as const;

export type PropertyTypeCode = (typeof PROPERTY_TYPES)[number]["code"];
export const PROPERTY_TYPE_CODES = PROPERTY_TYPES.map((p) => p.code) as [PropertyTypeCode, ...PropertyTypeCode[]];

export type AmenityGroup = "outdoor" | "security" | "utilities" | "parking" | "furnishing" | "building";

export const AMENITY_GROUPS: { code: AmenityGroup; label: string }[] = [
  { code: "outdoor", label: "Outdoor & lifestyle" },
  { code: "security", label: "Security" },
  { code: "utilities", label: "Utilities & connectivity" },
  { code: "parking", label: "Parking & access" },
  { code: "furnishing", label: "Furnishing & appliances" },
  { code: "building", label: "Building & extras" },
];

export const AMENITIES = [
  // Outdoor & lifestyle
  { code: "balcony", label: "Balcony", group: "outdoor" },
  { code: "private_garden", label: "Private garden", group: "outdoor" },
  { code: "shared_garden", label: "Shared garden", group: "outdoor" },
  { code: "pool", label: "Swimming pool", group: "outdoor" },
  { code: "braai_area", label: "Braai area", group: "outdoor" },
  { code: "pet_friendly", label: "Pet friendly", group: "outdoor" },
  // Security
  { code: "secure_complex", label: "Access-controlled complex", group: "security" },
  { code: "armed_response", label: "Armed response", group: "security" },
  { code: "cctv", label: "CCTV", group: "security" },
  { code: "electric_fencing", label: "Electric fencing", group: "security" },
  { code: "security_guard", label: "On-site security guard", group: "security" },
  { code: "burglar_bars", label: "Burglar bars", group: "security" },
  // Utilities & connectivity
  { code: "fibre_ready", label: "Fibre ready", group: "utilities" },
  { code: "uncapped_wifi", label: "Uncapped Wi-Fi included", group: "utilities" },
  { code: "backup_power", label: "Backup power / inverter", group: "utilities" },
  { code: "solar", label: "Solar panels", group: "utilities" },
  { code: "generator", label: "Generator", group: "utilities" },
  { code: "borehole", label: "Borehole", group: "utilities" },
  { code: "water_tank", label: "Water tank", group: "utilities" },
  { code: "prepaid_electricity", label: "Prepaid electricity", group: "utilities" },
  { code: "gas_stove", label: "Gas stove", group: "utilities" },
  { code: "aircon", label: "Air conditioning", group: "utilities" },
  { code: "heating", label: "Heating", group: "utilities" },
  // Parking & access
  { code: "parking", label: "Parking bay", group: "parking" },
  { code: "secure_parking", label: "Secure / covered parking", group: "parking" },
  { code: "garage", label: "Garage", group: "parking" },
  { code: "carport", label: "Carport", group: "parking" },
  { code: "visitor_parking", label: "Visitor parking", group: "parking" },
  { code: "wheelchair_accessible", label: "Wheelchair accessible", group: "parking" },
  { code: "elevator", label: "Lift / elevator", group: "parking" },
  // Furnishing & appliances
  { code: "furnished", label: "Furnished", group: "furnishing" },
  { code: "semi_furnished", label: "Semi-furnished", group: "furnishing" },
  { code: "unfurnished", label: "Unfurnished", group: "furnishing" },
  { code: "washing_machine", label: "Washing machine", group: "furnishing" },
  { code: "dishwasher", label: "Dishwasher", group: "furnishing" },
  { code: "tumble_dryer", label: "Tumble dryer", group: "furnishing" },
  { code: "fireplace", label: "Fireplace", group: "furnishing" },
  // Building & extras
  { code: "gym", label: "Gym", group: "building" },
  { code: "study", label: "Study / work nook", group: "building" },
  { code: "storage", label: "Storage space", group: "building" },
  { code: "laundry", label: "Laundry area", group: "building" },
  { code: "domestic_quarters", label: "Domestic quarters", group: "building" },
] as const satisfies readonly { code: string; label: string; group: AmenityGroup }[];

export type AmenityCode = (typeof AMENITIES)[number]["code"];
export const AMENITY_CODES = AMENITIES.map((a) => a.code) as [AmenityCode, ...AmenityCode[]];
export const AMENITY_LABELS: Record<string, string> = Object.fromEntries(AMENITIES.map((a) => [a.code, a.label]));

export type DealbreakerKind = "concern" | "feature" | "rule" | "custom";

export const DEALBREAKERS = [
  // Due-diligence concerns (used by review intelligence in Phase 5)
  { code: "concern:water_supply", label: "Water-supply complaints", kind: "concern" },
  { code: "concern:electricity_supply", label: "Electricity or load-shedding complaints", kind: "concern" },
  { code: "concern:security", label: "Security concerns", kind: "concern" },
  { code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" },
  { code: "concern:pests", label: "Pest complaints", kind: "concern" },
  { code: "concern:noise", label: "Noise complaints", kind: "concern" },
  { code: "concern:parking", label: "Parking problems", kind: "concern" },
  { code: "concern:connectivity", label: "Connectivity problems", kind: "concern" },
  { code: "concern:management", label: "Poor management", kind: "concern" },
  { code: "concern:deposit_disputes", label: "Deposit disputes", kind: "concern" },
  // Property features the tenant wants to avoid
  { code: "feature:ground_floor", label: "Ground-floor unit", kind: "feature" },
  { code: "feature:shared_bathroom", label: "Shared bathroom", kind: "feature" },
  { code: "feature:no_parking", label: "No parking", kind: "feature" },
  { code: "feature:no_outdoor_space", label: "No balcony or outdoor space", kind: "feature" },
  { code: "feature:electric_stove", label: "Electric stove only", kind: "feature" },
  // Rules that would rule a property out
  { code: "rule:no_pets", label: "Complex does not allow pets", kind: "rule" },
  { code: "rule:no_students", label: "Students not allowed", kind: "rule" },
  { code: "rule:no_children", label: "Children not allowed", kind: "rule" },
] as const satisfies readonly { code: string; label: string; kind: Exclude<DealbreakerKind, "custom"> }[];

export type CatalogDealbreakerCode = (typeof DEALBREAKERS)[number]["code"];
export const DEALBREAKER_CODES = DEALBREAKERS.map((d) => d.code) as [
  CatalogDealbreakerCode,
  ...CatalogDealbreakerCode[],
];
export const DEALBREAKER_BY_CODE: Record<string, { code: string; label: string; kind: DealbreakerKind }> =
  Object.fromEntries(DEALBREAKERS.map((d) => [d.code, d]));

export const DEALBREAKER_GROUPS: { kind: Exclude<DealbreakerKind, "custom">; label: string; description: string }[] = [
  { kind: "concern", label: "Issues to avoid", description: "Resident complaints and due-diligence red flags" },
  { kind: "feature", label: "Property features to avoid", description: "Physical characteristics you don't want" },
  { kind: "rule", label: "Rules that rule it out", description: "Complex or lease rules that don't suit you" },
];

export function amenityLabel(code: string): string {
  return AMENITY_LABELS[code] ?? code;
}

export function dealbreakerLabel(code: string, fallback?: string): string {
  return DEALBREAKER_BY_CODE[code]?.label ?? fallback ?? code;
}
