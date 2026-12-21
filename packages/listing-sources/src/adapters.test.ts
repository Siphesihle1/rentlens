import { describe, expect, it } from "vitest";
import {
  PORTAL_COVERAGE,
  PORTAL_LISTINGS,
  VIDEO_COVERAGE,
  VIDEO_PORTAL_EXPECTATIONS,
  getPortalListing,
  getVideoPost,
  queryPortalListings,
  queryVideoPosts,
} from "@rentlens/mock-data";
import { PropertyPortalAdapter } from "./adapters/property-portal.js";
import { VideoContentAdapter } from "./adapters/video-content.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function fakeFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => handler(String(input), init)) as typeof fetch;
}

function portalFetch(calls: string[] = []): typeof fetch {
  return fakeFetch((url) => {
    calls.push(url);
    const parsed = new URL(url);
    if (parsed.pathname === "/api/listings") {
      const page = Number(parsed.searchParams.get("page") ?? "1");
      const pageSize = Number(parsed.searchParams.get("pageSize") ?? "20");
      const result = queryPortalListings({ page, pageSize });
      return jsonResponse({ source: "property_portal", data: result.data, pagination: result.pagination });
    }
    if (parsed.pathname === "/api/coverage") {
      return jsonResponse({ ...PORTAL_COVERAGE, fetchedAt: "2026-12-21T00:00:00.000Z" });
    }
    if (parsed.pathname === "/api/health") return jsonResponse({ status: "ok" });
    if (parsed.pathname.startsWith("/api/listings/")) {
      const id = decodeURIComponent(parsed.pathname.split("/").pop() ?? "");
      const listing = getPortalListing(id);
      return listing
        ? jsonResponse({ source: "property_portal", data: listing })
        : jsonResponse({ error: "Not found" }, 404);
    }
    return jsonResponse({ error: "Not found" }, 404);
  });
}

function videoFetch(calls: string[] = []): typeof fetch {
  return fakeFetch((url) => {
    calls.push(url);
    const parsed = new URL(url);
    if (parsed.pathname === "/api/videos") {
      const page = Number(parsed.searchParams.get("page") ?? "1");
      const pageSize = Number(parsed.searchParams.get("pageSize") ?? "20");
      const result = queryVideoPosts({ page, pageSize });
      return jsonResponse({ source: "video_content_app", data: result.data, pagination: result.pagination });
    }
    if (parsed.pathname === "/api/coverage") {
      return jsonResponse({ ...VIDEO_COVERAGE, fetchedAt: "2026-12-21T00:00:00.000Z" });
    }
    if (parsed.pathname === "/api/health") return jsonResponse({ status: "ok" });
    if (parsed.pathname.startsWith("/api/videos/")) {
      const id = decodeURIComponent(parsed.pathname.split("/").pop() ?? "");
      const post = getVideoPost(id);
      return post
        ? jsonResponse({ source: "video_content_app", data: post })
        : jsonResponse({ error: "Not found" }, 404);
    }
    return jsonResponse({ error: "Not found" }, 404);
  });
}

const fastHttp = (fetchImpl: typeof fetch) => ({
  fetchImpl,
  rateLimitMs: 0,
  cacheTtlMs: 0,
  retryBaseDelayMs: 0,
  maxRetries: 1,
});

describe("PropertyPortalAdapter", () => {
  it("maps portal listings into the normalised shape with provenance", async () => {
    const adapter = new PropertyPortalAdapter({ baseUrl: "http://portal.test", http: fastHttp(portalFetch()) });
    const result = await adapter.search({ page: 1, pageSize: 5 });

    expect(result.source).toBe("property_portal");
    expect(result.listings).toHaveLength(5);
    expect(result.pagination).toEqual({
      page: 1,
      pageSize: 5,
      total: PORTAL_LISTINGS.length,
      totalPages: 4,
      hasMore: true,
    });
    expect(result.coverage?.gaps.length).toBeGreaterThan(0);

    const listing = result.listings.find((item) => item.sourceListingId === "PP-1001");
    expect(listing).toBeDefined();
    expect(listing).toMatchObject({
      source: "property_portal",
      sourceUrl: "http://portal.test/listing/PP-1001",
      title: "Modern 2-Bed Apartment with Balcony in Midrand",
      propertyType: "apartment",
      priceZar: 10900,
      depositZar: 10900,
      adminFeeZar: 950,
      otherRecurringFeesZar: null,
      bedrooms: 2,
      bathrooms: 1,
      sizeSqm: 78,
      parkingSpaces: 1,
      furnishing: "unfurnished",
      availableFrom: "2027-02-01",
      videoUrl: null,
      advertisedAt: "2026-12-18T08:15:00.000Z",
      sourceUpdatedAt: "2026-12-20T09:40:00.000Z",
    });
    expect(listing?.amenities).toEqual(["balcony", "secure_parking", "backup_power", "secure_complex", "fibre_ready"]);
    expect(listing?.images[0]?.url).toBe("http://portal.test/listings/midrand-2-bed-balcony-1.jpg");
    expect(listing?.agent).toMatchObject({ name: "Thandi Mokoena", agency: "Lente Property Group" });
    expect(listing?.location).toMatchObject({
      provinceCode: "GP",
      province: "Gauteng",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: null,
      streetAddress: "14 Lever Road, Halfway House",
      resolution: "exact",
    });
    const priceProv = listing?.provenance.find((entry) => entry.field === "priceZar");
    expect(priceProv).toMatchObject({
      sourceField: "priceZar",
      sourceUrl: "http://portal.test/listing/PP-1001",
      sourceValue: "10900",
    });
    expect(listing?.provenance.some((entry) => entry.field === "location" && entry.sourceField === "address")).toBe(
      true,
    );
  });

  it("passes search filters, pagination and incremental refresh params to the portal API", async () => {
    const calls: string[] = [];
    const adapter = new PropertyPortalAdapter({ baseUrl: "http://portal.test", http: fastHttp(portalFetch(calls)) });
    await adapter.search({
      page: 2,
      pageSize: 5,
      provinceCode: "GP",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: "Carlswald",
      minPriceZar: 5000,
      maxPriceZar: 12000,
      bedroomsMin: 2,
      bedroomsMax: 3,
      propertyTypes: ["apartment", "townhouse"],
      updatedSince: "2026-12-20T00:00:00.000Z",
      query: "balcony",
      latitude: -25.98,
      longitude: 28.05,
      radiusKm: 10,
    });
    const listingsUrl = new URL(calls.find((url) => new URL(url).pathname === "/api/listings")!);
    expect(Object.fromEntries(listingsUrl.searchParams.entries())).toMatchObject({
      page: "2",
      pageSize: "5",
      province: "GP",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: "Carlswald",
      minPrice: "5000",
      maxPrice: "12000",
      bedroomsMin: "2",
      bedroomsMax: "3",
      propertyType: "apartment,townhouse",
      updatedSince: "2026-12-20T00:00:00.000Z",
      q: "balcony",
      lat: "-25.98",
      lng: "28.05",
      radiusKm: "10",
    });
  });

  it("fetches single listings, coverage and health; missing listings return null", async () => {
    const adapter = new PropertyPortalAdapter({ baseUrl: "http://portal.test", http: fastHttp(portalFetch()) });
    expect((await adapter.getListing("PP-1004"))?.sourceListingId).toBe("PP-1004");
    expect(await adapter.getListing("does-not-exist")).toBeNull();
    const coverage = await adapter.fetchCoverage();
    expect(coverage).toMatchObject({ source: "property_portal", kind: "property_portal" });
    expect(coverage.gaps.length).toBeGreaterThan(0);
    expect(await adapter.healthCheck()).toMatchObject({ source: "property_portal", ok: true });
  });

  it("maps a portal listing without a street address to an approximate location", () => {
    const adapter = new PropertyPortalAdapter({ baseUrl: "http://portal.test", http: fastHttp(portalFetch()) });
    const mapped = adapter.mapListing({
      id: "X-1",
      title: "Suburb only listing",
      priceZar: 7000,
      address: { provinceCode: "GP", city: "Johannesburg", suburb: "Rosebank", latitude: -26.14, longitude: 28.04 },
    });
    expect(mapped.location.resolution).toBe("approximate");
    expect(mapped.location.suburb).toBe("Rosebank");
    expect(mapped.location.notes.join(" ")).toMatch(/No street address/);
    expect(mapped.depositZar).toBeNull();
    expect(mapped.adminFeeZar).toBeNull();
  });
});

describe("VideoContentAdapter", () => {
  const now = () => new Date("2026-12-21T00:00:00.000Z");
  const makeAdapter = (calls?: string[]) =>
    new VideoContentAdapter({ baseUrl: "http://video.test", now, http: fastHttp(videoFetch(calls)) });

  it("extracts normalised listings from overlay text and captions", async () => {
    const adapter = makeAdapter();
    const result = await adapter.search({ page: 1, pageSize: 20 });
    expect(result.source).toBe("video_content_app");
    expect(result.listings).toHaveLength(14);
    expect(result.pagination.total).toBe(14);
    expect(result.coverage?.gaps.length).toBeGreaterThan(0);

    const midrand = result.listings.find((listing) => listing.sourceListingId === "RT-001");
    expect(midrand).toMatchObject({
      source: "video_content_app",
      sourceUrl: "http://video.test/video/RT-001",
      title: "2-Bed Apartment in Midrand",
      propertyType: "apartment",
      priceZar: 10900,
      depositZar: null,
      adminFeeZar: null,
      bedrooms: 2,
      bathrooms: 1,
      sizeSqm: 78,
      parkingSpaces: null,
      furnishing: null,
      availableFrom: "2027-02-01",
      videoUrl: "http://video.test/videos/midrand-2-bed.mp4",
      advertisedAt: "2026-12-19T18:00:00.000Z",
    });
    expect(midrand?.amenities).toEqual(["balcony", "secure_parking", "backup_power"]);
    expect(midrand?.images[0]?.url).toBe("http://video.test/posters/midrand-2-bed.jpg");
    expect(midrand?.agent).toMatchObject({ name: "Thandi | Joburg Rentals", agency: null, phone: null, email: null });
    expect(midrand?.location).toMatchObject({
      provinceCode: "GP",
      province: "Gauteng",
      municipality: "City of Johannesburg",
      city: "Midrand",
      suburb: null,
      streetAddress: null,
      resolution: "approximate",
    });
    expect(midrand?.provenance.find((entry) => entry.field === "priceZar")).toMatchObject({
      sourceField: "onScreenText[2]",
      sourceValue: "R10 900 p/m",
    });
    expect(midrand?.provenance.some((entry) => entry.field === "depositZar" && entry.sourceValue === null)).toBe(true);
  });

  it("parses studios, sea views, pet-friendly listings and relative dates", async () => {
    const adapter = makeAdapter();
    const result = await adapter.search({ page: 1, pageSize: 20 });
    const studio = result.listings.find((listing) => listing.sourceListingId === "RT-005");
    expect(studio).toMatchObject({
      title: "Studio apartment in Observatory",
      propertyType: "studio",
      priceZar: 7900,
      bedrooms: 0,
      bathrooms: 1,
      sizeSqm: 34,
      furnishing: "furnished",
      availableFrom: "2027-01-15",
    });
    expect(studio?.amenities).toEqual(["furnished", "uncapped_wifi", "prepaid_electricity"]);
    expect(studio?.location).toMatchObject({ provinceCode: "WC", city: "Cape Town", suburb: "Observatory" });

    const seaView = result.listings.find((listing) => listing.sourceListingId === "RT-003");
    expect(seaView?.amenities).toEqual(["custom:sea_views", "balcony", "pool", "backup_power"]);
    expect(seaView?.location).toMatchObject({ provinceCode: "KZN", city: "Durban", suburb: "Umhlanga Rocks" });

    const petFriendly = result.listings.find((listing) => listing.sourceListingId === "RT-004");
    expect(petFriendly?.amenities).toEqual(["pet_friendly", "private_garden", "fibre_ready"]);
    expect(petFriendly?.location).toMatchObject({ provinceCode: "WC", city: "Cape Town", suburb: "Claremont" });
    expect(petFriendly?.availableFrom).toBe("2027-03-01");
  });

  it("matches the expected portal listings for cross-source duplicates", async () => {
    const adapter = makeAdapter();
    const videoResult = await adapter.search({ page: 1, pageSize: 20 });
    const portalAdapter = new PropertyPortalAdapter({ baseUrl: "http://portal.test", http: fastHttp(portalFetch()) });
    const portalResult = await portalAdapter.search({ page: 1, pageSize: 50 });

    for (const expectation of VIDEO_PORTAL_EXPECTATIONS) {
      const videoListing = videoResult.listings.find((listing) => listing.sourceListingId === expectation.videoId);
      expect(videoListing).toBeDefined();
      if (expectation.portalListingId) {
        const portalListing = portalResult.listings.find(
          (listing) => listing.sourceListingId === expectation.portalListingId,
        );
        expect(portalListing).toBeDefined();
        expect({
          priceZar: videoListing?.priceZar,
          bedrooms: videoListing?.bedrooms,
          bathrooms: videoListing?.bathrooms,
          sizeSqm: videoListing?.sizeSqm,
          propertyType: videoListing?.propertyType,
          provinceCode: videoListing?.location.provinceCode,
          city: videoListing?.location.city,
        }).toEqual({
          priceZar: portalListing?.priceZar,
          bedrooms: portalListing?.bedrooms,
          bathrooms: portalListing?.bathrooms,
          sizeSqm: portalListing?.sizeSqm,
          propertyType: portalListing?.propertyType,
          provinceCode: portalListing?.location.provinceCode,
          city: portalListing?.location.city,
        });
        // Video locations are approximate: when the overlay names a suburb the dataset knows, it must match.
        if (videoListing?.location.suburb) {
          expect(videoListing.location.suburb).toBe(portalListing?.location.suburb);
        }
      } else {
        const place = (videoListing?.location.suburb ?? videoListing?.location.city ?? "").toLowerCase();
        const duplicate = portalResult.listings.some(
          (portalListing) =>
            portalListing.priceZar === videoListing?.priceZar &&
            portalListing.bedrooms === videoListing?.bedrooms &&
            (portalListing.location.suburb ?? portalListing.location.city ?? "").toLowerCase() === place,
        );
        expect(duplicate).toBe(false);
      }
    }
  });

  it("ignores videos without a price and handles missing single videos", async () => {
    const adapter = makeAdapter();
    expect(
      adapter.mapVideoPost({
        id: "RT-X",
        onScreenText: ["SOMEWHERE, GAUTENG", "2 Bed · 1 Bath"],
        caption: "Just a tour, no price mentioned",
      }),
    ).toBeNull();
    expect((await adapter.getListing("RT-001"))?.sourceListingId).toBe("RT-001");
    expect(await adapter.getListing("missing")).toBeNull();
    expect(await adapter.healthCheck()).toMatchObject({ source: "video_content_app", ok: true });
  });

  it("forwards pagination and incremental refresh params to the video API", async () => {
    const calls: string[] = [];
    const adapter = makeAdapter(calls);
    await adapter.search({ page: 2, pageSize: 3, updatedSince: "2026-12-20T00:00:00.000Z", query: "midrand" });
    const url = new URL(calls.find((item) => new URL(item).pathname === "/api/videos")!);
    expect(Object.fromEntries(url.searchParams.entries())).toMatchObject({
      page: "2",
      pageSize: "3",
      updatedSince: "2026-12-20T00:00:00.000Z",
      q: "midrand",
    });
  });
});
