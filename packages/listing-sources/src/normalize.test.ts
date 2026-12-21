import { describe, expect, it } from "vitest";
import {
  normalizeAmenityLabels,
  parseAvailabilityText,
  parsePriceText,
  parseVideoFacts,
  parseVideoFeatures,
  resolveNormalizedLocation,
  resolveVideoLocation,
} from "./normalize.js";

describe("amenity normalisation", () => {
  it("maps catalogue labels and common aliases to canonical codes", () => {
    expect(normalizeAmenityLabels(["Balcony", "Secure parking", "Backup power", "Fibre ready", "Pool", "Gym"])).toEqual(
      ["balcony", "secure_parking", "backup_power", "fibre_ready", "pool", "gym"],
    );
    expect(normalizeAmenityLabels(["Uncapped Wi-Fi", "Garden", "Pet friendly", "Furnished"])).toEqual([
      "uncapped_wifi",
      "private_garden",
      "pet_friendly",
      "furnished",
    ]);
  });

  it("preserves unknown labels as custom amenities and de-duplicates", () => {
    expect(normalizeAmenityLabels(["Sea views", "Balcony", "Balcony", "  "])).toEqual(["custom:sea_views", "balcony"]);
  });
});

describe("video overlay parsing", () => {
  it("parses rand prices in several formats", () => {
    expect(parsePriceText("R11 500 p/m")).toBe(11500);
    expect(parsePriceText("R7,900")).toBe(7900);
    expect(parsePriceText("R11.5k p/m")).toBe(11500);
    expect(parsePriceText("No price here")).toBeNull();
  });

  it("parses bedroom/bathroom/size facts", () => {
    expect(parseVideoFacts("2 Bed · 1 Bath · 78 m²")).toEqual({ bedrooms: 2, bathrooms: 1, sizeSqm: 78 });
    expect(parseVideoFacts("Studio · 1 Bath · 34 m²")).toEqual({ bedrooms: 0, bathrooms: 1, sizeSqm: 34 });
    expect(parseVideoFacts("1 Bed · 1.5 Bath")).toEqual({ bedrooms: 1, bathrooms: 1.5, sizeSqm: null });
  });

  it("parses feature lines into amenity codes", () => {
    expect(parseVideoFeatures("Balcony · Secure parking · Backup power")).toEqual([
      "balcony",
      "secure_parking",
      "backup_power",
    ]);
    expect(parseVideoFeatures("Sea views · Balcony · Pool · Backup power")).toEqual([
      "custom:sea_views",
      "balcony",
      "pool",
      "backup_power",
    ]);
  });

  it("parses explicit and relative availability dates", () => {
    const now = new Date("2026-12-21T00:00:00.000Z");
    expect(parseAvailabilityText("Available 1 Feb 2027", now)).toEqual({ availableFrom: "2027-02-01", note: null });
    expect(parseAvailabilityText("Available 1 March 2027", now).availableFrom).toBe("2027-03-01");
    expect(parseAvailabilityText("Available 15 Jan", now).availableFrom).toBe("2027-01-15");
    expect(parseAvailabilityText("Available 25 Dec", now).availableFrom).toBe("2026-12-25");
    const immediate = parseAvailabilityText("Available immediately", now);
    expect(immediate.availableFrom).toBeNull();
    expect(immediate.note).toMatch(/available now/i);
  });
});

describe("location normalisation", () => {
  it("resolves a structured portal address and keeps supplied coordinates", () => {
    const location = resolveNormalizedLocation({
      provinceCode: "GP",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: "Midrand",
      streetAddress: "14 Lever Road, Halfway House",
      latitude: -25.9793,
      longitude: 28.0529,
    });
    expect(location).toMatchObject({
      provinceCode: "GP",
      province: "Gauteng",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: null,
      streetAddress: "14 Lever Road, Halfway House",
      latitude: -25.9793,
      longitude: 28.0529,
      resolution: "exact",
    });
  });

  it("marks missing street addresses as approximate and explains why", () => {
    const location = resolveNormalizedLocation({
      provinceCode: "GP",
      city: "Johannesburg",
      suburb: "Rosebank",
    });
    expect(location.provinceCode).toBe("GP");
    expect(location.municipality).toBe("City of Johannesburg");
    expect(location.city).toBe("Johannesburg");
    expect(location.suburb).toBe("Rosebank");
    expect(location.resolution).toBe("approximate");
    expect(location.notes.join(" ")).toMatch(/No street address supplied/);
  });

  it("disambiguates place names using the province and notes ambiguity without one", () => {
    const gauteng = resolveNormalizedLocation({ place: "Rosebank", provinceCode: "GP" });
    expect(gauteng.provinceCode).toBe("GP");
    expect(gauteng.city).toBe("Johannesburg");
    expect(gauteng.suburb).toBe("Rosebank");

    const westernCape = resolveNormalizedLocation({ place: "Rosebank", provinceCode: "WC" });
    expect(westernCape.provinceCode).toBe("WC");
    expect(westernCape.city).toBe("Cape Town");

    const ambiguous = resolveNormalizedLocation({ place: "Rosebank" });
    expect(ambiguous.notes.join(" ")).toMatch(/ambiguous across/);
  });

  it("handles unresolved places with and without coordinates", () => {
    const unresolved = resolveNormalizedLocation({ place: "Nowhereville", province: "Gauteng" });
    expect(unresolved.provinceCode).toBe("GP");
    expect(unresolved.resolution).toBe("unresolved");
    expect(unresolved.latitude).toBeNull();
    expect(unresolved.notes.join(" ")).toMatch(/Could not match/);

    const withCoords = resolveNormalizedLocation({ place: "Nowhereville", latitude: -30.1, longitude: 25.2 });
    expect(withCoords.resolution).toBe("approximate");
    expect(withCoords.latitude).toBe(-30.1);
    expect(withCoords.notes.join(" ")).toMatch(/supplied coordinates/);
  });

  it("resolves video location overlays using hashtags as a province hint", () => {
    const rosebank = resolveVideoLocation("ROSEBANK, JOHANNESBURG", ["rosebank", "johannesburg", "gauteng"]);
    expect(rosebank).toMatchObject({
      provinceCode: "GP",
      city: "Johannesburg",
      suburb: "Rosebank",
      resolution: "approximate",
    });

    const hatfield = resolveVideoLocation("HATFIELD, PRETORIA", ["hatfield", "pretoria", "gauteng"]);
    expect(hatfield).toMatchObject({ provinceCode: "GP", city: "Pretoria", suburb: "Hatfield" });

    const umhlanga = resolveVideoLocation("UMHLANGA ROCKS, KWAZULU-NATAL", ["umhlanga", "kzn"]);
    expect(umhlanga).toMatchObject({ provinceCode: "KZN", city: "Durban", suburb: "Umhlanga Rocks" });

    const observatory = resolveVideoLocation("OBSERVATORY, CAPE TOWN", ["observatory", "capetown", "westerncape"]);
    expect(observatory).toMatchObject({ provinceCode: "WC", city: "Cape Town", suburb: "Observatory" });
  });
});
