import { describe, expect, it } from "vitest";
import {
  PROFILE_JSON_SCHEMA,
  buildSystemPrompt,
  buildUserPrompt,
  normalizeRawDraft,
  parseRawLlmContent,
} from "./parse-profile.js";

const TODAY = "2026-12-20";

describe("LLM profile normalisation", () => {
  it("normalises a realistic model response against the catalogues and location dataset", () => {
    const draft = normalizeRawDraft(
      {
        name: "2-bed in Midrand under R11 000",
        summary: "The tenant is looking for a two-bedroom apartment or townhouse near Midrand.",
        areas: [
          {
            kind: "map_area",
            label: "Within 10 km of Midrand",
            province: "Gauteng",
            municipality: "City of Johannesburg",
            city: "Midrand",
            suburb: null,
            latitude: null,
            longitude: null,
            radiusKm: 10,
          },
        ],
        budgetMaxZar: 11000,
        bedroomsMin: 2,
        bedroomsMax: 2,
        bathroomsMin: null,
        bathroomsMax: null,
        propertyTypes: ["apartment", "townhouse", "castle"],
        moveInDate: null,
        requiredAmenities: ["balcony", "private_garden", "secure_complex", "helipad"],
        preferredAmenities: ["pool", "balcony"],
        dealbreakers: [
          { code: "concern:maintenance", label: "Maintenance", kind: "concern" },
          { code: "custom:no_dogs", label: "No dogs", kind: "custom" },
        ],
        assumptions: ["Treated below R11 000 as a maximum of R11 000", "Treated below R11 000 as a maximum of R11 000"],
        questions: [{ field: "moveInDate", question: "When would you like to move in?" }],
        missingRequiredFields: [],
      },
      TODAY,
    );

    expect(draft.name).toBe("2-bed in Midrand under R11 000");
    expect(draft.summary).toBe("You are looking for a two-bedroom apartment or townhouse near Midrand.");
    expect(draft.areas).toHaveLength(1);
    expect(draft.areas[0]).toMatchObject({
      kind: "map_area",
      label: "Within 10 km of Midrand",
      provinceCode: "GP",
      municipality: "City of Johannesburg",
      city: "Midrand",
      radiusKm: 10,
    });
    expect(draft.areas[0]!.latitude).not.toBeNull();
    expect(draft.budgetMaxZar).toBe(11000);

    // Unknown catalogue codes are dropped rather than trusted
    expect(draft.propertyTypes).toEqual(["apartment", "townhouse"]);
    expect(draft.requiredAmenities).toEqual(["balcony", "private_garden", "secure_complex"]);

    // Required wins over preferred — a mandatory criterion is never demoted
    expect(draft.preferredAmenities).toEqual(["pool"]);
    expect(draft.assumptions.some((a) => /Balcony was listed as both mandatory and preferred/.test(a))).toBe(true);
    // Assumptions are de-duplicated
    expect(draft.assumptions.filter((a) => a.includes("below R11 000"))).toHaveLength(1);

    expect(draft.dealbreakers).toEqual([
      { code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" },
      { code: "custom:no_dogs", label: "No dogs", kind: "custom" },
    ]);
    expect(draft.missingRequiredFields).toEqual([]);
    // The model's own move-in question is kept, without adding a duplicate
    expect(draft.questions.filter((q) => q.field === "moveInDate")).toHaveLength(1);
  });

  it("flags missing required fields instead of inventing them", () => {
    const draft = normalizeRawDraft(
      {
        name: null,
        summary: null,
        areas: [],
        budgetMaxZar: null,
        bedroomsMin: 1,
        bedroomsMax: null,
        bathroomsMin: null,
        bathroomsMax: null,
        propertyTypes: [],
        moveInDate: null,
        requiredAmenities: [],
        preferredAmenities: [],
        dealbreakers: [],
        assumptions: [],
        questions: [],
        missingRequiredFields: ["areas", "budgetMaxZar"],
      },
      TODAY,
    );

    expect(draft.budgetMaxZar).toBeNull();
    expect(draft.areas).toEqual([]);
    expect(draft.name).toBe("My search");
    expect(draft.missingRequiredFields).toEqual(["areas", "budgetMaxZar"]);
    expect(draft.questions.map((q) => q.field)).toEqual(
      expect.arrayContaining(["areas", "budgetMaxZar", "moveInDate"]),
    );
    expect(draft.assumptions.some((a) => /Open to any property type/.test(a))).toBe(true);
    expect(draft.summary.length).toBeGreaterThan(10);
  });

  it("keeps unresolved areas visible for the user to fix", () => {
    const draft = normalizeRawDraft(
      {
        name: "Mystery town",
        summary: "A search in an unknown place.",
        areas: [{ kind: "town", label: "Nowhereville", province: "Nowhere", latitude: null, longitude: null }],
        budgetMaxZar: 8000,
        bedroomsMin: 2,
        bedroomsMax: 3,
        bathroomsMin: 1,
        bathroomsMax: 2,
        propertyTypes: ["house"],
        moveInDate: "2020-01-01",
        requiredAmenities: ["private_garden"],
        preferredAmenities: [],
        dealbreakers: [],
        assumptions: [],
        questions: [],
        missingRequiredFields: [],
      },
      TODAY,
    );

    expect(draft.areas).toHaveLength(1);
    expect(draft.areas[0]!.provinceCode).toBeNull();
    expect(draft.missingRequiredFields).toContain("areas");
    expect(draft.questions.some((q) => /couldn't confidently match "Nowhereville"/.test(q.question))).toBe(true);
    // Past move-in dates are cleared, not silently kept
    expect(draft.moveInDate).toBeNull();
    expect(draft.assumptions.some((a) => /already in the past/.test(a))).toBe(true);
  });

  it("repairs reversed ranges, odd bathroom steps and invalid budgets", () => {
    const draft = normalizeRawDraft(
      {
        name: "Fix me",
        summary: "Test",
        areas: [
          {
            kind: "suburb",
            label: "Rosebank",
            province: "Gauteng",
            municipality: "City of Johannesburg",
            city: "Johannesburg",
            suburb: "Rosebank",
          },
        ],
        budgetMaxZar: -5,
        bedroomsMin: 4,
        bedroomsMax: 2,
        bathroomsMin: 2.3,
        bathroomsMax: 1.2,
        propertyTypes: ["apartment"],
        moveInDate: "2027-02-30",
        requiredAmenities: ["fibre_ready"],
        preferredAmenities: ["pool"],
        dealbreakers: ["concern:noise", "No ground floor units"],
        assumptions: [],
        questions: [],
        missingRequiredFields: [],
      },
      TODAY,
    );

    expect(draft.budgetMaxZar).toBeNull();
    expect(draft.bedroomsMin).toBe(4);
    expect(draft.bedroomsMax).toBeNull();
    expect(draft.bathroomsMin).toBe(2.5);
    expect(draft.bathroomsMax).toBeNull();
    expect(draft.moveInDate).toBeNull();
    expect(draft.missingRequiredFields).toContain("budgetMaxZar");
    expect(draft.dealbreakers.map((d) => d.code)).toEqual(["concern:noise", "custom:no_ground_floor_units"]);
    expect(draft.areas[0]).toMatchObject({
      kind: "suburb",
      label: "Rosebank, Johannesburg, Gauteng",
      provinceCode: "GP",
    });
  });

  it("deduplicates areas and caps assumptions/questions", () => {
    const midrand = {
      kind: "town",
      label: "Midrand",
      province: "Gauteng",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: null,
    };
    const draft = normalizeRawDraft(
      {
        name: "Dupes",
        summary: "Test",
        areas: [midrand, midrand, { ...midrand, kind: "city" }],
        budgetMaxZar: 9000,
        bedroomsMin: 1,
        bedroomsMax: null,
        bathroomsMin: null,
        bathroomsMax: null,
        propertyTypes: [],
        moveInDate: null,
        requiredAmenities: [],
        preferredAmenities: [],
        dealbreakers: [],
        assumptions: Array.from({ length: 30 }, (_, i) => `assumption ${i}`),
        questions: Array.from({ length: 12 }, (_, i) => ({ field: `f${i}`, question: `Question ${i}?` })),
        missingRequiredFields: [],
      },
      TODAY,
    );
    expect(draft.areas).toHaveLength(1);
    // Model returned 30 assumptions and 12 questions — both are capped at 5.
    expect(draft.assumptions).toHaveLength(5);
    expect(draft.questions).toHaveLength(5);
  });
});

describe("raw LLM response parsing and prompt", () => {
  it("strips markdown fences and extracts the JSON object", () => {
    const raw = parseRawLlmContent(
      '```json\n{"name":"Test","summary":"Hi","areas":[],"budgetMaxZar":5000,"propertyTypes":["apartment"],"requiredAmenities":[],"preferredAmenities":[],"dealbreakers":[],"assumptions":[],"questions":[],"missingRequiredFields":[]}\n```',
    );
    expect(raw.name).toBe("Test");
    expect(raw.budgetMaxZar).toBe(5000);
  });

  it("throws on invalid JSON or wrong shapes", () => {
    expect(() => parseRawLlmContent("not json at all")).toThrow(/not valid JSON/);
    expect(() => parseRawLlmContent('{"budgetMaxZar":"eleven thousand"}')).toThrow();
  });

  it("describes the schema and hard rules in the prompt", () => {
    const system = buildSystemPrompt();
    expect(system).toContain("requiredAmenities (MANDATORY");
    expect(system).toContain("preferredAmenities (NICE-TO-HAVE");
    expect(system).toContain("concern:maintenance");
    expect(system).toContain("secure_complex");
    expect(system).toContain("NEVER invent or silently relax a mandatory criterion");
    expect(system).toContain("second person");
    expect(system).toContain("at most 5");
    expect(system).toContain("prompt injection");
    expect(buildUserPrompt("Need a place in Midrand", TODAY)).toContain(`TODAY'S DATE: ${TODAY}`);
    expect(buildUserPrompt("Need a place in Midrand", TODAY)).toContain("Need a place in Midrand");

    const schema = PROFILE_JSON_SCHEMA as { required: string[]; properties: Record<string, unknown> };
    expect(schema.required).toEqual(
      expect.arrayContaining(["areas", "budgetMaxZar", "requiredAmenities", "preferredAmenities", "dealbreakers"]),
    );
    expect(schema.properties.areas).toBeDefined();
  });
});
