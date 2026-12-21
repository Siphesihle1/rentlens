import { PORTAL_LISTINGS } from "./listings.js";
import type { Pagination, PortalListing, PortalQueryParams, VideoPost, VideoQueryParams } from "./types.js";
import { VIDEO_POSTS } from "./videos.js";

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function paginate<T>(items: T[], page: number, pageSize: number): { data: T[]; pagination: Pagination } {
  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasMore: start + pageSize < total,
    },
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function sameText(a: string | undefined, b: string | undefined): boolean {
  return (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();
}

export function queryPortalListings(params: PortalQueryParams = {}): { data: PortalListing[]; pagination: Pagination } {
  const page = clampInt(params.page, 1, 1, 10_000);
  const pageSize = clampInt(params.pageSize, 20, 1, 50);
  const updatedSince = params.updatedSince ? new Date(params.updatedSince) : null;
  const validUpdatedSince = updatedSince && !Number.isNaN(updatedSince.getTime()) ? updatedSince : null;
  const propertyTypes = params.propertyType
    ? params.propertyType
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean)
    : [];
  const query = params.q?.trim().toLowerCase() ?? "";

  const filtered = PORTAL_LISTINGS.filter((listing) => {
    if (params.province) {
      const wanted = params.province.trim().toLowerCase();
      if (listing.address.provinceCode.toLowerCase() !== wanted && listing.address.province.toLowerCase() !== wanted) {
        return false;
      }
    }
    if (params.municipality && !sameText(listing.address.municipality, params.municipality)) return false;
    if (params.city && !sameText(listing.address.city, params.city)) return false;
    if (params.suburb && !sameText(listing.address.suburb, params.suburb)) return false;
    if (params.minPrice !== undefined && listing.priceZar < params.minPrice) return false;
    if (params.maxPrice !== undefined && listing.priceZar > params.maxPrice) return false;
    if (params.bedroomsMin !== undefined && listing.bedrooms < params.bedroomsMin) return false;
    if (params.bedroomsMax !== undefined && listing.bedrooms > params.bedroomsMax) return false;
    if (propertyTypes.length > 0 && !propertyTypes.includes(listing.propertyType)) return false;
    if (validUpdatedSince && new Date(listing.updatedAt).getTime() < validUpdatedSince.getTime()) return false;
    if (
      params.lat !== undefined &&
      params.lng !== undefined &&
      params.radiusKm !== undefined &&
      haversineKm(params.lat, params.lng, listing.address.latitude, listing.address.longitude) > params.radiusKm
    ) {
      return false;
    }
    if (query) {
      const haystack = [
        listing.title,
        listing.description,
        listing.address.suburb,
        listing.address.city,
        listing.address.province,
        listing.amenities.join(" "),
        listing.propertyType,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  }).sort((a, b) => {
    const byDate = new Date(b.listedAt).getTime() - new Date(a.listedAt).getTime();
    return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
  });

  return paginate(filtered, page, pageSize);
}

export function getPortalListing(idOrSlug: string): PortalListing | undefined {
  const key = idOrSlug.trim().toLowerCase();
  return PORTAL_LISTINGS.find((listing) => listing.id.toLowerCase() === key || listing.slug.toLowerCase() === key);
}

export function queryVideoPosts(params: VideoQueryParams = {}): { data: VideoPost[]; pagination: Pagination } {
  const page = clampInt(params.page, 1, 1, 10_000);
  const pageSize = clampInt(params.pageSize, 20, 1, 50);
  const updatedSince = params.updatedSince ? new Date(params.updatedSince) : null;
  const validUpdatedSince = updatedSince && !Number.isNaN(updatedSince.getTime()) ? updatedSince : null;
  const hashtag = params.hashtag?.trim().replace(/^#/, "").toLowerCase() ?? "";
  const query = params.q?.trim().toLowerCase() ?? "";

  const filtered = VIDEO_POSTS.filter((post) => {
    if (validUpdatedSince && new Date(post.updatedAt).getTime() < validUpdatedSince.getTime()) return false;
    if (hashtag && !post.hashtags.some((tag) => tag.toLowerCase() === hashtag)) return false;
    if (query) {
      const haystack = [post.caption, post.hashtags.join(" "), post.onScreenText.join(" "), post.author.displayName]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  }).sort((a, b) => {
    const byDate = new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
    return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
  });

  return paginate(filtered, page, pageSize);
}

export function getVideoPost(idOrSlug: string): VideoPost | undefined {
  const key = idOrSlug.trim().toLowerCase();
  return VIDEO_POSTS.find((post) => post.id.toLowerCase() === key || post.slug.toLowerCase() === key);
}
