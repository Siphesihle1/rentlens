/**
 * GraphQL documents shared by the browser client (via /api/graphql) and the
 * Next.js BFF auth route handlers (which talk to the API directly to set the
 * HttpOnly session cookie).
 */

const AREA_FIELDS = `kind label provinceCode municipality city suburb latitude longitude radiusKm`;
const DEALBREAKER_FIELDS = `code label kind`;
const USER_FIELDS = `id email name createdAt`;
const PROFILE_FIELDS = `id name description areas { ${AREA_FIELDS} } budgetMaxZar bedroomsMin bedroomsMax bathroomsMin bathroomsMax propertyTypes moveInDate requiredAmenities preferredAmenities dealbreakers { ${DEALBREAKER_FIELDS} } createdAt updatedAt`;

export const ME_QUERY = `query Me { me { ${USER_FIELDS} } }`;

export const LOGIN_MUTATION = `mutation Login($input: LoginInput!) { login(input: $input) { user { ${USER_FIELDS} } token expiresAt } }`;

export const REGISTER_MUTATION = `mutation Register($input: RegisterInput!) { register(input: $input) { user { ${USER_FIELDS} } token expiresAt } }`;

export const LOGOUT_MUTATION = `mutation Logout { logout { ok } }`;

export const PROFILES_QUERY = `query SearchProfiles { searchProfiles { ${PROFILE_FIELDS} } }`;

export const PROFILE_QUERY = `query SearchProfile($id: ID!) { searchProfile(id: $id) { ${PROFILE_FIELDS} } }`;

export const CREATE_PROFILE_MUTATION = `mutation CreateSearchProfile($input: SearchProfileInput!) { createSearchProfile(input: $input) { ${PROFILE_FIELDS} } }`;

export const UPDATE_PROFILE_MUTATION = `mutation UpdateSearchProfile($id: ID!, $input: SearchProfileInput!) { updateSearchProfile(id: $id, input: $input) { ${PROFILE_FIELDS} } }`;

export const DELETE_PROFILE_MUTATION = `mutation DeleteSearchProfile($id: ID!) { deleteSearchProfile(id: $id) { ok id } }`;

export const PARSE_DESCRIPTION_MUTATION = `mutation ParseSearchDescription($description: String!) {
  parseSearchDescription(description: $description) {
    draft {
      name
      summary
      areas { ${AREA_FIELDS} }
      budgetMaxZar
      bedroomsMin
      bedroomsMax
      bathroomsMin
      bathroomsMax
      propertyTypes
      moveInDate
      requiredAmenities
      preferredAmenities
      dealbreakers { ${DEALBREAKER_FIELDS} }
      assumptions
      questions { field question }
      missingRequiredFields
    }
    meta { model durationMs parsedAt }
  }
}`;

export const HEALTH_QUERY = `query Health { health { status database llm version time } }`;

// ---------------------------------------------------------------------------
// Phase 2 — collected listings, source coverage and ingestion refreshes
// ---------------------------------------------------------------------------

const COVERAGE_FIELDS = `source displayName kind regions totalListings notes gaps fetchedAt`;
const SYNC_RUN_FIELDS = `id source trigger status startedAt finishedAt durationMs pagesFetched listingsFetched listingsNew listingsUpdated listingsUnchanged listingsRemoved errorMessage coverage { ${COVERAGE_FIELDS} }`;
const LISTING_FIELDS = `id source sourceListingId sourceUrl title description propertyType priceZar depositZar adminFeeZar otherRecurringFeesZar bedrooms bathrooms sizeSqm parkingSpaces furnishing availableFrom location { provinceCode province municipality city suburb streetAddress latitude longitude resolution notes } amenities images { url alt } agent { name agency phone email whatsapp } videoUrl advertisedAt sourceUpdatedAt provenance { field sourceField sourceValue sourceUrl note } isActive firstSeenAt lastSeenAt lastCheckedAt`;

export const LISTING_SOURCES_QUERY = `query ListingSources { listingSources { source displayName kind activeListings gaps lastRun { ${SYNC_RUN_FIELDS} } lastSuccessfulRun { ${SYNC_RUN_FIELDS} } coverage { ${COVERAGE_FIELDS} } } }`;

export const LISTINGS_QUERY = `query Listings($input: ListingsQueryInput) { listings(input: $input) { total page pageSize totalPages hasMore sourcesIncluded coverageNotes listings { ${LISTING_FIELDS} } } }`;

export const REFRESH_LISTINGS_MUTATION = `mutation RefreshListings($sources: [String!], $mode: String) { refreshListings(sources: $sources, mode: $mode) { status trigger startedAt finishedAt totalNew totalUpdated totalUnchanged totalRemoved runs { ${SYNC_RUN_FIELDS} } } }`;
