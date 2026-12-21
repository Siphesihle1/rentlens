/** Shared types for the two mock platforms (property portal + short-video app). */

export type MockProvinceCode = "EC" | "FS" | "GP" | "KZN" | "LP" | "MP" | "NC" | "NW" | "WC";

export interface PortalAddress {
  provinceCode: MockProvinceCode;
  province: string;
  municipality: string;
  city: string;
  suburb: string;
  streetAddress?: string;
  latitude: number;
  longitude: number;
}

export interface PortalAgent {
  name: string;
  agency: string;
  phone: string;
  email: string;
  whatsapp?: string;
}

/** A rental listing as published by the mock property portal (Rental Property style, rentals only). */
export interface PortalListing {
  id: string;
  slug: string;
  title: string;
  propertyType:
    | "apartment"
    | "townhouse"
    | "house"
    | "cluster"
    | "duplex"
    | "cottage"
    | "granny_flat"
    | "studio"
    | "room"
    | "penthouse"
    | "other";
  priceZar: number;
  depositZar: number | null;
  adminFeeZar: number | null;
  bedrooms: number;
  bathrooms: number;
  parkingSpaces: number;
  sizeSqm: number | null;
  furnishing: "furnished" | "semi_furnished" | "unfurnished";
  availableFrom: string | null;
  address: PortalAddress;
  amenities: string[];
  description: string;
  images: string[];
  agent: PortalAgent;
  listedAt: string;
  updatedAt: string;
  /** Path on the mock portal, e.g. /listing/PP-1001 */
  sourcePath: string;
  featured?: boolean;
}

export interface PortalQueryParams {
  page?: number;
  pageSize?: number;
  province?: string;
  municipality?: string;
  city?: string;
  suburb?: string;
  minPrice?: number;
  maxPrice?: number;
  bedroomsMin?: number;
  bedroomsMax?: number;
  propertyType?: string;
  updatedSince?: string;
  q?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface VideoAuthor {
  handle: string;
  displayName: string;
  verified: boolean;
  avatarColor: string;
}

export interface VideoComment {
  username: string;
  text: string;
  likes: number;
}

/** A short vertical video post on the mock TikTok-style app. */
export interface VideoPost {
  id: string;
  slug: string;
  caption: string;
  hashtags: string[];
  /** Text overlays shown on the video (as would be extracted by OCR). */
  onScreenText: string[];
  author: VideoAuthor;
  stats: { likes: number; comments: number; shares: number; saves: number };
  music: string;
  videoUrl: string;
  posterUrl: string;
  durationSec: number;
  postedAt: string;
  updatedAt: string;
  comments: VideoComment[];
}

export interface VideoQueryParams {
  page?: number;
  pageSize?: number;
  updatedSince?: string;
  hashtag?: string;
  q?: string;
}

export interface MockCoverage {
  source: string;
  displayName: string;
  kind: string;
  regions: MockProvinceCode[];
  totalListings: number;
  notes: string[];
  gaps: string[];
}
