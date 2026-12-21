import { describe, expect, it } from "vitest";
import {
  AMENITY_CODES,
  DEALBREAKER_CODES,
  PROPERTY_TYPE_CODES,
  draftToFormValues,
  emptyProfileFormValues,
  formatBathrooms,
  formatBedrooms,
  formatMoveInDate,
  formatZar,
  missingRequiredFields,
  normalizeDealbreaker,
  profileToFormValues,
  searchProfileInputSchema,
  searchProfileSchema,
  suggestProfileName,
  type SearchProfileInput,
} from "./index.js";
import {
  SA_PROVINCES,
  areaFromCandidate,
  areaKey,
  candidateFromSelection,
  findBestLocation,
  mapAreaFromPoint,
  resolveLlmArea,
  searchLocations,
} from "./locations.js";

function validProfile(overrides: Partial<SearchProfileInput> = {}): SearchProfileInput {
  return {
    name: "Midrand 2-bed",
    description: "Find me a two-bedroom place in Midrand under R11 000",
    areas: [
      {
        kind: "map_area",
        label: "Within 10 km of Midrand",
        provinceCode: "GP",
        municipality: "City of Johannesburg",
        city: "Midrand",
        suburb: null,
        latitude: -25.9992,
        longitude: 28.1263,
        radiusKm: 10,
      },
    ],
    budgetMaxZar: 11000,
    bedroomsMin: 2,
    bedroomsMax: 2,
    bathroomsMin: 1,
    bathroomsMax: null,
    propertyTypes: ["apartment", "townhouse"],
    moveInDate: "2027-03-01",
    requiredAmenities: ["balcony", "secure_complex"],
    preferredAmenities: ["pool", "fibre_ready"],
    dealbreakers: [{ code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" }],
    ...overrides,
  };
}

describe("search profile schema", () => {
  it("accepts a complete, valid profile", () => {
    const result = searchProfileInputSchema.safeParse(validProfile());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.budgetMaxZar).toBe(11000);
      expect(result.data.requiredAmenities).toEqual(["balcony", "secure_complex"]);
    }
  });

  it("rejects an empty profile with friendly messages", () => {
    const result = searchProfileInputSchema.safeParse({
      ...validProfile(),
      name: "",
      areas: [],
      budgetMaxZar: null,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Give this search a name");
      expect(messages).toContain("Add at least one search area");
      expect(messages).toContain("Set a maximum monthly budget");
    }
  });

  it("rejects a budget below R1 000 and fractional rand amounts", () => {
    expect(searchProfileInputSchema.safeParse(validProfile({ budgetMaxZar: 999 })).success).toBe(false);
    expect(searchProfileInputSchema.safeParse(validProfile({ budgetMaxZar: 11000.5 })).success).toBe(false);
  });

  it("rejects reversed bedroom and bathroom ranges", () => {
    const bedrooms = searchProfileInputSchema.safeParse(validProfile({ bedroomsMin: 3, bedroomsMax: 2 }));
    expect(bedrooms.success).toBe(false);
    if (!bedrooms.success) {
      expect(bedrooms.error.issues.some((i) => i.path.join(".") === "bedroomsMax")).toBe(true);
    }
    const bathrooms = searchProfileInputSchema.safeParse(validProfile({ bathroomsMin: 2, bathroomsMax: 1.5 }));
    expect(bathrooms.success).toBe(false);
  });

  it("never allows an amenity to be both mandatory and a preference", () => {
    const result = searchProfileInputSchema.safeParse(
      validProfile({ requiredAmenities: ["balcony"], preferredAmenities: ["balcony", "pool"] }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path.join(".") === "preferredAmenities");
      expect(issue?.message).toContain("Already listed as required: balcony");
    }
  });

  it("rejects duplicate areas, amenities, property types and dealbreakers", () => {
    const area = validProfile().areas[0]!;
    expect(searchProfileInputSchema.safeParse(validProfile({ areas: [area, area] })).success).toBe(false);
    expect(
      searchProfileInputSchema.safeParse(validProfile({ propertyTypes: ["apartment", "apartment"] })).success,
    ).toBe(false);
    expect(
      searchProfileInputSchema.safeParse(validProfile({ requiredAmenities: ["balcony", "balcony"] })).success,
    ).toBe(false);
    const dealbreaker = { code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" as const };
    expect(searchProfileInputSchema.safeParse(validProfile({ dealbreakers: [dealbreaker, dealbreaker] })).success).toBe(
      false,
    );
  });

  it("rejects unknown catalogue codes", () => {
    expect(searchProfileInputSchema.safeParse(validProfile({ requiredAmenities: ["helipad" as never] })).success).toBe(
      false,
    );
    expect(searchProfileInputSchema.safeParse(validProfile({ propertyTypes: ["castle" as never] })).success).toBe(
      false,
    );
    expect(
      searchProfileInputSchema.safeParse(
        validProfile({ dealbreakers: [{ code: "concern:aliens", label: "Aliens", kind: "concern" }] }),
      ).success,
    ).toBe(false);
    expect(
      searchProfileInputSchema.safeParse(
        validProfile({ requiredAmenities: [...AMENITY_CODES], preferredAmenities: [] }),
      ).success,
    ).toBe(true);
    expect(searchProfileInputSchema.safeParse(validProfile({ propertyTypes: [...PROPERTY_TYPE_CODES] })).success).toBe(
      true,
    );
  });

  it("requires areas to be resolvable or a map radius", () => {
    const unresolved = {
      kind: "town" as const,
      label: "Nowhereville",
      provinceCode: null,
      municipality: null,
      city: null,
      suburb: null,
      latitude: null,
      longitude: null,
      radiusKm: null,
    };
    expect(searchProfileInputSchema.safeParse(validProfile({ areas: [unresolved] })).success).toBe(false);
    const mapWithoutCentre = { ...validProfile().areas[0]!, latitude: null, longitude: null };
    expect(searchProfileInputSchema.safeParse(validProfile({ areas: [mapWithoutCentre] })).success).toBe(false);
    const mapWithoutRadius = { ...validProfile().areas[0]!, radiusKm: null };
    expect(searchProfileInputSchema.safeParse(validProfile({ areas: [mapWithoutRadius] })).success).toBe(false);
  });

  it("validates move-in dates", () => {
    expect(searchProfileInputSchema.safeParse(validProfile({ moveInDate: "2027-02-30" })).success).toBe(false);
    expect(searchProfileInputSchema.safeParse(validProfile({ moveInDate: "01/03/2027" })).success).toBe(false);
    expect(searchProfileInputSchema.safeParse(validProfile({ moveInDate: "2027-03-01" })).success).toBe(true);
    expect(searchProfileInputSchema.safeParse(validProfile({ moveInDate: null })).success).toBe(true);
  });

  it("accepts custom dealbreakers only with kind 'custom'", () => {
    const custom = { code: "custom:no_street_facing_units", label: "No street-facing units", kind: "custom" as const };
    expect(searchProfileInputSchema.safeParse(validProfile({ dealbreakers: [custom] })).success).toBe(true);
    expect(
      searchProfileInputSchema.safeParse(validProfile({ dealbreakers: [{ ...custom, kind: "concern" }] })).success,
    ).toBe(false);
    expect(DEALBREAKER_CODES.length).toBeGreaterThan(10);
  });

  it("validates persisted profiles with ids", () => {
    const persisted = searchProfileSchema.safeParse({
      ...validProfile(),
      id: "6a1f6a52-3a0b-4d6f-9a61-2f1a4f0e9b11",
      createdAt: "2026-12-20T18:00:00.000Z",
      updatedAt: "2026-12-20T18:00:00.000Z",
    });
    expect(persisted.success).toBe(true);
  });
});

describe("form helpers", () => {
  it("suggests a readable profile name", () => {
    expect(suggestProfileName(validProfile().areas, 11000)).toBe("Midrand under R11 000");
    const town = areaFromCandidate(findBestLocation("Rosebank") ?? findBestLocation("Midrand")!);
    expect(suggestProfileName([town], 12500)).toContain("under R12 500");
    expect(suggestProfileName([], null)).toBe("My search");
  });

  it("round-trips between profiles, drafts and form values", () => {
    const values = profileToFormValues(validProfile());
    expect(values.budgetMaxZar).toBe(11000);
    expect(missingRequiredFields(values)).toEqual([]);
    expect(missingRequiredFields(emptyProfileFormValues())).toEqual(["areas", "budgetMaxZar"]);

    const draft = {
      name: "Draft",
      summary: "Summary",
      areas: validProfile().areas,
      budgetMaxZar: 11000,
      bedroomsMin: 2,
      bedroomsMax: null,
      bathroomsMin: null,
      bathroomsMax: null,
      propertyTypes: ["apartment" as const],
      moveInDate: null,
      requiredAmenities: ["balcony" as const],
      preferredAmenities: [],
      dealbreakers: [],
      assumptions: [],
      questions: [],
      missingRequiredFields: [],
    };
    const form = draftToFormValues(draft);
    expect(form.bedroomsMin).toBe(2);
    expect(form.bathroomsMin).toBe(0);
    expect(form.requiredAmenities).toEqual(["balcony"]);
  });

  it("normalises custom dealbreakers into stable codes", () => {
    expect(normalizeDealbreaker({ code: "concern:water_supply" })).toEqual({
      code: "concern:water_supply",
      label: "Water-supply complaints",
      kind: "concern",
    });
    const custom = normalizeDealbreaker({ label: "No street-facing units" });
    expect(custom?.code).toBe("custom:no_street_facing_units");
    expect(custom?.kind).toBe("custom");
    expect(normalizeDealbreaker({ label: "   " })).toBeNull();
  });
});

describe("formatting", () => {
  it("formats rand with spaces", () => {
    expect(formatZar(11000)).toBe("R11 000");
    expect(formatZar(950)).toBe("R950");
    expect(formatZar(1250000)).toBe("R1 250 000");
  });

  it("formats bedroom and bathroom ranges", () => {
    expect(formatBedrooms(0, null)).toBe("Any bedrooms");
    expect(formatBedrooms(2, null)).toBe("2+ bedrooms");
    expect(formatBedrooms(2, 2)).toBe("2 bedrooms");
    expect(formatBedrooms(2, 3)).toBe("2–3 bedrooms");
    expect(formatBedrooms(0, 2)).toBe("Up to 2 bedrooms");
    expect(formatBathrooms(1.5, null)).toBe("1.5+ bathrooms");
    expect(formatBathrooms(0, null)).toBe("Any bathrooms");
  });

  it("formats move-in dates and handles flexible dates", () => {
    expect(formatMoveInDate(null)).toBe("Flexible");
    expect(formatMoveInDate("2027-03-01")).toMatch(/2027/);
    expect(formatMoveInDate("2027-03-01")).toMatch(/Mar/);
  });
});

describe("South African location dataset", () => {
  it("covers all nine provinces with municipalities, towns and suburbs", () => {
    expect(SA_PROVINCES.map((p) => p.code).sort()).toEqual(["EC", "FS", "GP", "KZN", "LP", "MP", "NC", "NW", "WC"]);
    const municipalities = SA_PROVINCES.reduce((n, p) => n + p.municipalities.length, 0);
    const towns = SA_PROVINCES.reduce((n, p) => n + p.municipalities.reduce((m, mu) => m + mu.towns.length, 0), 0);
    const suburbs = SA_PROVINCES.reduce(
      (n, p) => n + p.municipalities.reduce((m, mu) => m + mu.towns.reduce((s, t) => s + t.suburbs.length, 0), 0),
      0,
    );
    expect(municipalities).toBeGreaterThanOrEqual(200);
    expect(towns).toBeGreaterThanOrEqual(1000);
    expect(suburbs).toBeGreaterThanOrEqual(1200);
  });

  it("searches locations with aliases and shorthands", () => {
    expect(searchLocations("Midrand")[0]?.name).toBe("Midrand");
    expect(searchLocations("jhb").some((r) => /johannesburg/i.test(r.label))).toBe(true);
    expect(searchLocations("port elizabeth").some((r) => /gqeberha/i.test(r.name))).toBe(true);
    expect(searchLocations("cpt").some((r) => /cape town/i.test(r.label))).toBe(true);
    expect(searchLocations("Rosebank")[0]?.kind).toBe("suburb");
    expect(searchLocations("")).toEqual([]);
  });

  it("resolves LLM areas against the canonical dataset", () => {
    const town = resolveLlmArea({
      kind: "town",
      label: "Midrand",
      province: "Gauteng",
      municipality: "City of Johannesburg",
    });
    expect(["city", "town"]).toContain(town.kind);
    expect(town.label).toBe("Midrand, Gauteng");
    expect(town.provinceCode).toBe("GP");
    expect(town.municipality).toBe("City of Johannesburg");
    expect(town.latitude).toBeLessThan(-25);
    expect(town.longitude).toBeGreaterThan(27);

    const radius = resolveLlmArea({
      kind: "map_area",
      label: "Within 10 km of Midrand",
      city: "Midrand",
      province: "Gauteng",
      radiusKm: 10,
    });
    expect(radius.kind).toBe("map_area");
    expect(radius.label).toBe("Within 10 km of Midrand");
    expect(radius.radiusKm).toBe(10);
    expect(radius.provinceCode).toBe("GP");
    expect(radius.latitude).not.toBeNull();

    const pe = resolveLlmArea({ kind: "city", label: "Port Elizabeth", province: "Eastern Cape" });
    expect(pe.label).toMatch(/Gqeberha/);
    expect(pe.provinceCode).toBe("EC");

    const province = resolveLlmArea({ kind: "province", label: "Gauteng", province: "Gauteng" });
    expect(province.provinceCode).toBe("GP");

    const unknown = resolveLlmArea({ kind: "town", label: "Nowhereville", province: "Nowhere" });
    expect(unknown.provinceCode).toBeNull();
    expect(unknown.label).toBe("Nowhereville");
  });

  it("builds areas from the cascading picker and from map points", () => {
    const gp = SA_PROVINCES.find((p) => p.code === "GP")!;
    const jhb = gp.municipalities.find((m) => m.name === "City of Johannesburg")!;
    const midrand = jhb.towns.find((t) => t.name === "Midrand")!;

    const provinceArea = areaFromCandidate(candidateFromSelection({ provinceCode: "GP" })!);
    expect(provinceArea).toMatchObject({ kind: "province", label: "Gauteng", provinceCode: "GP" });

    const townArea = areaFromCandidate(
      candidateFromSelection({ provinceCode: "GP", municipalityId: jhb.id, townId: midrand.id })!,
    );
    expect(townArea.kind).toBe("town");
    expect(townArea.label).toBe("Midrand, Gauteng");
    expect(townArea.municipality).toBe("City of Johannesburg");

    const midrandPlace = findBestLocation("Midrand")!;
    const mapArea = mapAreaFromPoint(midrandPlace.latitude, midrandPlace.longitude, 12);
    expect(mapArea.kind).toBe("map_area");
    expect(mapArea.radiusKm).toBe(12);
    expect(mapArea.label).toBe("Within 12 km of Midrand");
    expect(mapArea.provinceCode).toBe("GP");
    expect(areaKey(mapArea)).toMatch(/^map_area|/);
    expect(areaKey(mapArea)).toMatch(/|12$/);
  });
});
