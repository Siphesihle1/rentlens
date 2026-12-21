import type { ParseDescriptionResponse } from "@rentlens/shared";

/** Deterministic AI interpretation used by the E2E tests (no network / LLM dependency). */
export function buildParseFixture(): ParseDescriptionResponse {
  return {
    draft: {
      name: "Midrand 2-bed under R11 000",
      summary:
        "A two-bedroom apartment or townhouse within 10 km of Midrand under R11 000 per month, with a balcony or private garden and secure complex. Maintenance and water-supply complaints are dealbreakers.",
      areas: [
        {
          kind: "map_area",
          label: "Within 10 km of Midrand",
          provinceCode: "GP",
          municipality: "City of Johannesburg",
          city: "Midrand",
          suburb: null,
          latitude: -25.9793,
          longitude: 28.0529,
          radiusKm: 10,
        },
      ],
      budgetMaxZar: 11000,
      bedroomsMin: 2,
      bedroomsMax: 2,
      bathroomsMin: null,
      bathroomsMax: null,
      propertyTypes: ["apartment", "townhouse"],
      moveInDate: null,
      requiredAmenities: ["balcony", "private_garden", "secure_complex"],
      preferredAmenities: ["pool", "fibre_ready"],
      dealbreakers: [
        { code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" },
        { code: "concern:water_supply", label: "Water-supply complaints", kind: "concern" },
      ],
      assumptions: [
        "Treated 'below R11 000' as a maximum monthly rent of R11 000",
        "Balcony OR private garden: both marked required — please confirm which (or either) is acceptable",
        "Treated 'good security' as an access-controlled complex",
      ],
      questions: [
        {
          field: "requiredAmenities",
          question: "Is a balcony or a private garden acceptable (either one), or do you need one specifically?",
        },
        { field: "moveInDate", question: "When would you like to move in?" },
      ],
      missingRequiredFields: [],
    },
    meta: {
      model: "accounts/fireworks/models/deepseek-v4p1-flash",
      durationMs: 4200,
      parsedAt: new Date().toISOString(),
    },
  };
}

export function buildIncompleteFixture(): ParseDescriptionResponse {
  const base = buildParseFixture();
  return {
    ...base,
    draft: {
      ...base.draft,
      name: null,
      areas: [
        {
          kind: "town",
          label: "Nowhereville",
          provinceCode: null,
          municipality: null,
          city: null,
          suburb: null,
          latitude: null,
          longitude: null,
          radiusKm: null,
        },
      ],
      budgetMaxZar: null,
      bedroomsMin: null,
      bedroomsMax: null,
      requiredAmenities: [],
      preferredAmenities: [],
      dealbreakers: [],
      assumptions: [],
      questions: [{ field: "budgetMaxZar", question: "What is your maximum monthly budget?" }],
      missingRequiredFields: ["areas", "budgetMaxZar"],
    },
  };
}
