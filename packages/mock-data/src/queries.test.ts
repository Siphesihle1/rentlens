import { describe, expect, it } from "vitest";
import {
  PORTAL_LISTINGS,
  VIDEO_PORTAL_EXPECTATIONS,
  VIDEO_POSTS,
  getPortalListing,
  getVideoPost,
  queryPortalListings,
  queryVideoPosts,
} from "./index.js";

describe("mock dataset", () => {
  it("covers all nine provinces on the property portal", () => {
    const provinces = new Set(PORTAL_LISTINGS.map((listing) => listing.address.provinceCode));
    expect([...provinces].sort()).toEqual(["EC", "FS", "GP", "KZN", "LP", "MP", "NC", "NW", "WC"]);
  });

  it("has videos for listed and unlisted apartments", () => {
    const listed = VIDEO_PORTAL_EXPECTATIONS.filter((expectation) => expectation.portalListingId !== null);
    const unlisted = VIDEO_PORTAL_EXPECTATIONS.filter((expectation) => expectation.portalListingId === null);
    expect(listed.length).toBeGreaterThanOrEqual(3);
    expect(unlisted.length).toBeGreaterThanOrEqual(2);
    for (const expectation of listed) {
      expect(getPortalListing(expectation.portalListingId!)).toBeDefined();
    }
    expect(VIDEO_POSTS).toHaveLength(14);
  });
});

describe("portal listing queries", () => {
  it("paginates nationwide results", () => {
    const page1 = queryPortalListings({ page: 1, pageSize: 5 });
    expect(page1.data).toHaveLength(5);
    expect(page1.pagination).toEqual({
      page: 1,
      pageSize: 5,
      total: PORTAL_LISTINGS.length,
      totalPages: 4,
      hasMore: true,
    });
    const last = queryPortalListings({ page: 4, pageSize: 5 });
    expect(last.data).toHaveLength(PORTAL_LISTINGS.length - 15);
    expect(last.pagination.hasMore).toBe(false);
  });

  it("filters by geography, price, bedrooms and property type", () => {
    const gp = queryPortalListings({ province: "GP", maxPrice: 12000, bedroomsMin: 2 });
    expect(gp.data.map((listing) => listing.id).sort()).toEqual(["PP-1001", "PP-1005", "PP-1019"]);
    const midrand = queryPortalListings({ city: "Midrand" });
    expect(midrand.data.every((listing) => listing.address.city === "Midrand")).toBe(true);
    const townhouses = queryPortalListings({ propertyType: "townhouse" });
    expect(townhouses.data.length).toBeGreaterThan(0);
    expect(townhouses.data.every((listing) => listing.propertyType === "townhouse")).toBe(true);
  });

  it("filters by radius around a point", () => {
    const nearMidrand = queryPortalListings({ lat: -25.9793, lng: 28.0529, radiusKm: 20 });
    expect(nearMidrand.data.map((listing) => listing.id)).toEqual(expect.arrayContaining(["PP-1001", "PP-1019"]));
    expect(nearMidrand.data.some((listing) => listing.address.provinceCode === "WC")).toBe(false);
  });

  it("supports incremental refresh with updatedSince", () => {
    const recent = queryPortalListings({ updatedSince: "2026-12-20T00:00:00.000Z" });
    expect(recent.data.map((listing) => listing.id).sort()).toEqual([
      "PP-1001",
      "PP-1004",
      "PP-1007",
      "PP-1010",
      "PP-1019",
    ]);
  });

  it("finds listings by id or slug", () => {
    expect(getPortalListing("PP-1001")?.slug).toBe("midrand-2-bed-balcony");
    expect(getPortalListing("midrand-2-bed-balcony")?.id).toBe("PP-1001");
    expect(getPortalListing("missing")).toBeUndefined();
  });
});

describe("video queries", () => {
  it("paginates and filters by hashtag and updatedSince", () => {
    const page = queryVideoPosts({ page: 1, pageSize: 3 });
    expect(page.data).toHaveLength(3);
    expect(page.pagination.total).toBe(14);
    expect(page.pagination.hasMore).toBe(true);
    const capeTown = queryVideoPosts({ hashtag: "#capetown" });
    expect(capeTown.data.map((post) => post.id).sort()).toEqual(["RT-004", "RT-005", "RT-010", "RT-014"]);
    const recent = queryVideoPosts({ updatedSince: "2026-12-20T00:00:00.000Z" });
    expect(recent.data.map((post) => post.id).sort()).toEqual(["RT-001", "RT-002", "RT-003", "RT-004", "RT-008"]);
  });

  it("finds videos by id or slug", () => {
    expect(getVideoPost("RT-001")?.slug).toBe("midrand-2-bed");
    expect(getVideoPost("umhlanga-2-bed")?.id).toBe("RT-003");
  });
});
