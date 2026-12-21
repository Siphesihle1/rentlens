import { z } from "zod";
import {
  AMENITY_CODES,
  DEALBREAKER_BY_CODE,
  DEALBREAKER_CODES,
  PROPERTY_TYPE_CODES,
  type AmenityCode,
  type DealbreakerKind,
  type PropertyTypeCode,
} from "./catalog.js";
import { SA_PROVINCE_CODES, areaKey, normalizePlaceName, type DraftArea } from "./locations.js";

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const provinceCodeSchema = z.enum(SA_PROVINCE_CODES);
export const areaKindSchema = z.enum(["province", "municipality", "city", "town", "suburb", "map_area"]);
export const propertyTypeSchema = z.enum(PROPERTY_TYPE_CODES);
export const amenitySchema = z.enum(AMENITY_CODES);
export const dealbreakerKindSchema = z.enum(["concern", "feature", "rule", "custom"]);

export const draftAreaSchema = z.object({
  kind: areaKindSchema,
  label: z.string().trim().min(1, "Area needs a name").max(180),
  provinceCode: provinceCodeSchema.nullable(),
  municipality: z.string().trim().max(140).nullable(),
  city: z.string().trim().max(140).nullable(),
  suburb: z.string().trim().max(140).nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  radiusKm: z.number().min(1).max(100).nullable(),
});

export const searchAreaSchema = draftAreaSchema.superRefine((area, ctx) => {
  if (area.kind === "map_area") {
    if (area.latitude == null || area.longitude == null) {
      ctx.addIssue({ code: "custom", path: ["latitude"], message: "Map areas need a centre point" });
    }
    if (area.radiusKm == null) {
      ctx.addIssue({ code: "custom", path: ["radiusKm"], message: "Map areas need a radius between 1 and 100 km" });
    }
  } else if (!area.provinceCode) {
    ctx.addIssue({
      code: "custom",
      path: ["provinceCode"],
      message: "Choose a province so this area can be matched to listings",
    });
  }
});

export const dealbreakerSchema = z
  .object({
    code: z.string().trim().min(1).max(90),
    label: z.string().trim().min(1, "Dealbreaker needs a label").max(140),
    kind: dealbreakerKindSchema,
  })
  .superRefine((value, ctx) => {
    if (value.code.startsWith("custom:")) {
      if (value.kind !== "custom") {
        ctx.addIssue({ code: "custom", path: ["kind"], message: "Custom dealbreakers must use kind 'custom'" });
      }
      return;
    }
    if (!DEALBREAKER_BY_CODE[value.code]) {
      ctx.addIssue({
        code: "custom",
        path: ["code"],
        message: "Use a catalogue dealbreaker or a code starting with 'custom:'",
      });
    }
  });

export type SearchArea = z.infer<typeof draftAreaSchema>;
export type Dealbreaker = z.infer<typeof dealbreakerSchema>;
export type PropertyTypeCodeValue = PropertyTypeCode;
export type AmenityCodeValue = AmenityCode;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// ---------------------------------------------------------------------------
// Search profile input (the canonical, strict contract)
// ---------------------------------------------------------------------------

export const profileBaseShape = {
  name: z.string().trim().min(1, "Give this search a name").max(80, "Keep the name under 80 characters"),
  description: z.string().trim().max(4000, "Keep the description under 4,000 characters").nullable(),
  areas: z.array(searchAreaSchema).min(1, "Add at least one search area").max(20, "Use 20 areas or fewer"),
  budgetMaxZar: z
    .number({ error: "Set a maximum monthly budget" })
    .int("Use a whole rand amount")
    .min(1000, "Budget must be at least R1,000")
    .max(500000, "That budget looks unrealistically high"),
  bedroomsMin: z.number().int().min(0).max(10),
  bedroomsMax: z.number().int().min(0).max(10).nullable(),
  bathroomsMin: z.number().min(0).max(10).multipleOf(0.5, "Use increments of 0.5 bathrooms"),
  bathroomsMax: z.number().min(0).max(10).multipleOf(0.5, "Use increments of 0.5 bathrooms").nullable(),
  propertyTypes: z.array(propertyTypeSchema).max(12),
  moveInDate: z
    .string()
    .regex(ISO_DATE, "Use the YYYY-MM-DD date format")
    .refine(isValidIsoDate, "That move-in date doesn't exist")
    .nullable(),
  requiredAmenities: z.array(amenitySchema).max(50),
  preferredAmenities: z.array(amenitySchema).max(50),
  dealbreakers: z.array(dealbreakerSchema).max(30),
};

type ProfileLike = {
  areas: SearchArea[];
  bedroomsMin: number;
  bedroomsMax: number | null;
  bathroomsMin: number;
  bathroomsMax: number | null;
  propertyTypes: PropertyTypeCode[];
  requiredAmenities: AmenityCode[];
  preferredAmenities: AmenityCode[];
  dealbreakers: Dealbreaker[];
};

function refineProfile(value: ProfileLike, ctx: z.RefinementCtx) {
  if (value.bedroomsMax != null && value.bedroomsMax < value.bedroomsMin) {
    ctx.addIssue({ code: "custom", path: ["bedroomsMax"], message: "Maximum bedrooms can't be less than the minimum" });
  }
  if (value.bathroomsMax != null && value.bathroomsMax < value.bathroomsMin) {
    ctx.addIssue({
      code: "custom",
      path: ["bathroomsMax"],
      message: "Maximum bathrooms can't be less than the minimum",
    });
  }
  if (new Set(value.propertyTypes).size !== value.propertyTypes.length) {
    ctx.addIssue({ code: "custom", path: ["propertyTypes"], message: "Property types must be unique" });
  }
  if (new Set(value.requiredAmenities).size !== value.requiredAmenities.length) {
    ctx.addIssue({ code: "custom", path: ["requiredAmenities"], message: "Required amenities must be unique" });
  }
  if (new Set(value.preferredAmenities).size !== value.preferredAmenities.length) {
    ctx.addIssue({ code: "custom", path: ["preferredAmenities"], message: "Preferred amenities must be unique" });
  }
  const overlap = value.requiredAmenities.filter((a) => value.preferredAmenities.includes(a));
  if (overlap.length > 0) {
    ctx.addIssue({
      code: "custom",
      path: ["preferredAmenities"],
      message: `Already listed as required: ${overlap.join(", ")}`,
    });
  }
  const seenAreas = new Set<string>();
  value.areas.forEach((area, index) => {
    const key = areaKey(area);
    if (seenAreas.has(key)) {
      ctx.addIssue({ code: "custom", path: ["areas", index], message: "This area is already in the list" });
    }
    seenAreas.add(key);
  });
  const seenDealbreakers = new Set<string>();
  value.dealbreakers.forEach((d, index) => {
    const key = d.code.startsWith("custom:") ? `custom:${normalizePlaceName(d.label)}` : d.code;
    if (seenDealbreakers.has(key)) {
      ctx.addIssue({ code: "custom", path: ["dealbreakers", index], message: "This dealbreaker is already listed" });
    }
    seenDealbreakers.add(key);
  });
}

export const searchProfileInputSchema = z.object(profileBaseShape).superRefine(refineProfile);

export const searchProfileSchema = z
  .object({
    ...profileBaseShape,
    id: z.string().uuid(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .superRefine(refineProfile);

export type SearchProfileInput = z.infer<typeof searchProfileInputSchema>;
export type SearchProfile = z.infer<typeof searchProfileSchema>;
export type SearchProfileInputShape = typeof profileBaseShape;

// ---------------------------------------------------------------------------
// Natural-language draft (LLM output after server-side normalisation)
// ---------------------------------------------------------------------------

export const profileQuestionSchema = z.object({
  field: z.string().min(1),
  question: z.string().min(1),
});

export const profileDraftSchema = z.object({
  name: z.string().nullable(),
  summary: z.string(),
  areas: z.array(draftAreaSchema).max(20),
  budgetMaxZar: z.number().int().nullable(),
  bedroomsMin: z.number().int().min(0).max(10).nullable(),
  bedroomsMax: z.number().int().min(0).max(10).nullable(),
  bathroomsMin: z.number().min(0).max(10).nullable(),
  bathroomsMax: z.number().min(0).max(10).nullable(),
  propertyTypes: z.array(propertyTypeSchema),
  moveInDate: z.string().regex(ISO_DATE).nullable(),
  requiredAmenities: z.array(amenitySchema),
  preferredAmenities: z.array(amenitySchema),
  dealbreakers: z.array(dealbreakerSchema),
  assumptions: z.array(z.string()),
  questions: z.array(profileQuestionSchema),
  missingRequiredFields: z.array(z.string()),
});

export type ProfileDraft = z.infer<typeof profileDraftSchema>;
export type ProfileQuestion = z.infer<typeof profileQuestionSchema>;

export const parseDescriptionRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(15, "Tell us a little more — at least 15 characters")
    .max(4000, "Keep the description under 4,000 characters"),
});

export const parseDescriptionResponseSchema = z.object({
  draft: profileDraftSchema,
  meta: z.object({
    model: z.string(),
    durationMs: z.number(),
    parsedAt: z.string(),
  }),
});

export type ParseDescriptionRequest = z.infer<typeof parseDescriptionRequestSchema>;
export type ParseDescriptionResponse = z.infer<typeof parseDescriptionResponseSchema>;

// ---------------------------------------------------------------------------
// Form-friendly values (nullable fields while the user is still filling in)
// ---------------------------------------------------------------------------

export interface ProfileFormValues {
  name: string;
  description: string | null;
  areas: DraftArea[];
  budgetMaxZar: number | null;
  bedroomsMin: number;
  bedroomsMax: number | null;
  bathroomsMin: number;
  bathroomsMax: number | null;
  propertyTypes: PropertyTypeCode[];
  moveInDate: string | null;
  requiredAmenities: AmenityCode[];
  preferredAmenities: AmenityCode[];
  dealbreakers: Dealbreaker[];
}

export function emptyProfileFormValues(): ProfileFormValues {
  return {
    name: "",
    description: null,
    areas: [],
    budgetMaxZar: null,
    bedroomsMin: 0,
    bedroomsMax: null,
    bathroomsMin: 0,
    bathroomsMax: null,
    propertyTypes: [],
    moveInDate: null,
    requiredAmenities: [],
    preferredAmenities: [],
    dealbreakers: [],
  };
}

export function profileToFormValues(profile: SearchProfile | SearchProfileInput): ProfileFormValues {
  return {
    name: profile.name,
    description: profile.description,
    areas: profile.areas,
    budgetMaxZar: profile.budgetMaxZar,
    bedroomsMin: profile.bedroomsMin,
    bedroomsMax: profile.bedroomsMax,
    bathroomsMin: profile.bathroomsMin,
    bathroomsMax: profile.bathroomsMax,
    propertyTypes: [...profile.propertyTypes],
    moveInDate: profile.moveInDate,
    requiredAmenities: [...profile.requiredAmenities],
    preferredAmenities: [...profile.preferredAmenities],
    dealbreakers: [...profile.dealbreakers],
  };
}

export function draftToFormValues(draft: ProfileDraft): ProfileFormValues {
  return {
    name: draft.name ?? "",
    description: null,
    areas: draft.areas,
    budgetMaxZar: draft.budgetMaxZar,
    bedroomsMin: draft.bedroomsMin ?? 0,
    bedroomsMax: draft.bedroomsMax,
    bathroomsMin: draft.bathroomsMin ?? 0,
    bathroomsMax: draft.bathroomsMax,
    propertyTypes: [...draft.propertyTypes],
    moveInDate: draft.moveInDate,
    requiredAmenities: [...draft.requiredAmenities],
    preferredAmenities: [...draft.preferredAmenities],
    dealbreakers: [...draft.dealbreakers],
  };
}

/** Fields that must be filled in before a profile can be saved. */
export function missingRequiredFields(values: ProfileFormValues): string[] {
  const missing: string[] = [];
  if (values.areas.length === 0) missing.push("areas");
  if (values.budgetMaxZar == null) missing.push("budgetMaxZar");
  if (values.areas.some((a) => a.kind !== "map_area" && !a.provinceCode)) missing.push("areas");
  return [...new Set(missing)];
}

export function suggestProfileName(areas: DraftArea[], budgetMaxZar: number | null): string {
  const first = areas[0];
  let place = "My";
  if (first) {
    place = first.label.split(",")[0]?.trim() || first.label;
    if (first.kind === "map_area") place = first.label.replace(/^Within \d+ km of /i, "");
  }
  if (budgetMaxZar) {
    const grouped = String(Math.round(budgetMaxZar)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return `${place} under R${grouped}`;
  }
  return `${place} search`;
}

export function normalizeDealbreaker(input: {
  code?: string | null;
  label?: string | null;
  kind?: string | null;
}): Dealbreaker | null {
  const rawCode = (input.code ?? "").trim();
  const catalogEntry = rawCode ? DEALBREAKER_BY_CODE[rawCode] : undefined;
  if (catalogEntry) {
    return { code: catalogEntry.code, label: catalogEntry.label, kind: catalogEntry.kind as DealbreakerKind };
  }
  const label = (input.label ?? "").trim();
  if (!label) return null;
  const slug = normalizePlaceName(label).replace(/\s+/g, "_").slice(0, 60) || "dealbreaker";
  const kind: DealbreakerKind =
    input.kind === "concern" || input.kind === "feature" || input.kind === "rule" ? input.kind : "custom";
  return { code: rawCode.startsWith("custom:") ? rawCode : `custom:${slug}`, label, kind };
}

export const DEALBREAKER_CODE_VALUES = DEALBREAKER_CODES;

// ---------------------------------------------------------------------------
// Auth & API DTOs
// ---------------------------------------------------------------------------

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const registerRequestSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(200)
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number"),
});

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const authResponseSchema = z.object({
  user: userSchema,
  token: z.string(),
  expiresAt: z.string(),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  database: z.enum(["ok", "unreachable"]),
  llm: z.enum(["configured", "not_configured"]),
  version: z.string(),
  time: z.string(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  fields: z.record(z.string(), z.array(z.string())).optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
