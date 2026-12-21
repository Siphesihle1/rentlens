import { expect, test, type Page } from "@playwright/test";
import { buildIncompleteFixture, buildParseFixture } from "./fixtures";

const API_URL = (process.env.E2E_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");
const PASSWORD = "TestPass123";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${Date.now()}.${Math.floor(Math.random() * 100000)}@example.com`;
}

async function registerUser(page: Page, prefix = "tenant"): Promise<{ email: string; password: string }> {
  const email = uniqueEmail(prefix);
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Tenant");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard?welcome=1");
  return { email, password: PASSWORD };
}

async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/dashboard");
}

function section(page: Page, heading: string) {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: heading }) });
}

interface GraphQLResult {
  data?: {
    health?: { status: string; database: string; llm: string; version: string; time: string };
    register?: { token: string; user: { id: string; email: string } };
    createSearchProfile?: { id: string; name: string; budgetMaxZar: number; areas: Array<{ label: string }> } | null;
    searchProfiles?: Array<{ id: string }>;
    searchProfile?: { id: string; name: string; budgetMaxZar: number } | null;
    logout?: { ok: boolean };
    me?: { id: string } | null;
    listingSources?: Array<{
      source: string;
      displayName: string;
      activeListings: number;
      gaps: string[];
      lastRun: { status: string; errorMessage: string | null } | null;
    }>;
    listings?: {
      total: number;
      sourcesIncluded: string[];
      coverageNotes: string[];
      listings: Array<{
        id: string;
        source: string;
        sourceListingId: string;
        sourceUrl: string;
        title: string;
        priceZar: number;
        videoUrl: string | null;
        firstSeenAt: string;
        lastCheckedAt: string;
        provenance: Array<{ field: string; sourceField: string; sourceUrl: string }>;
        location: { provinceCode: string | null; city: string | null; suburb: string | null };
      }>;
    };
    refreshListings?: {
      status: string;
      totalNew: number;
      totalUpdated: number;
      totalUnchanged: number;
      totalRemoved: number;
      runs: Array<{
        source: string;
        status: string;
        listingsFetched: number;
        listingsNew: number;
        listingsUpdated: number;
        listingsUnchanged: number;
        errorMessage: string | null;
      }>;
    };
  };
  errors?: Array<{ message: string; extensions?: { code?: string; fields?: Record<string, string[]> } }>;
}

/**
 * Intercept only the `parseSearchDescription` GraphQL mutation so tests are
 * deterministic without touching the real LLM; every other operation continues
 * to the real API/database.
 */
async function mockParse(page: Page, build: (description: string) => unknown, onCall?: () => void): Promise<void> {
  await page.route("**/api/graphql", async (route) => {
    const body = route.request().postDataJSON() as { query?: string; variables?: { description?: string } } | null;
    if (body?.query?.includes("parseSearchDescription")) {
      onCall?.();
      const description = body.variables?.description ?? "";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { parseSearchDescription: build(description) } }),
      });
      return;
    }
    await route.continue();
  });
}

test.describe("RentLens Phase 1", () => {
  test("landing page, registration, auth guard and sign out", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Rent with your\s+eyes wide open/i })).toBeVisible();
    await expect(page.getByText("Phase 1 is live")).toBeVisible();

    await page.getByRole("link", { name: "Build your search profile" }).click();
    await page.waitForURL("**/register");

    const { email } = await registerUser(page, "auth");
    await expect(page.getByText("Welcome to RentLens, Test!")).toBeVisible();
    await expect(page.getByRole("heading", { name: "What does your next home look like?" })).toBeVisible();

    // Sign out clears the session and protected routes redirect to /login
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
    await page.goto("/dashboard");
    await page.waitForURL("**/login");

    await login(page, email, PASSWORD);
    await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Test\./ })).toBeVisible();
  });

  test("natural-language brief → review → save → edit → persists → delete", async ({ page }) => {
    await registerUser(page, "nl");
    await page.goto("/dashboard/profiles/new");

    await page.getByRole("button", { name: /Midrand · 2-bed · R11 000/ }).click();
    await expect(page.locator("#brief")).toHaveValue(/two-bedroom apartment or townhouse/);

    // Mock only the LLM call so the test is deterministic; everything else hits the real API.
    let parseCalls = 0;
    await mockParse(
      page,
      () => buildParseFixture(),
      () => {
        parseCalls++;
      },
    );

    await page.getByRole("button", { name: /Interpret with AI/ }).click();
    await expect(page.getByRole("heading", { name: /Here's what we understood/ })).toBeVisible();
    expect(parseCalls).toBe(1);

    // AI assumptions and questions are surfaced for confirmation
    await expect(page.getByText(/Balcony OR private garden: both marked required/)).toBeVisible();
    await expect(page.getByText(/Is a balcony or a private garden acceptable/)).toBeVisible();

    // Structured fields are pre-filled
    await expect(page.locator("#profile-name")).toHaveValue("Midrand 2-bed under R11 000");
    await expect(page.locator("#budget")).toHaveValue("11 000");

    // Mandatory vs preferences are clearly separated and pre-selected correctly
    const mandatory = section(page, "Mandatory criteria");
    const preferences = section(page, "Preferences");
    await expect(mandatory.getByRole("button", { name: "Balcony", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(mandatory.getByRole("button", { name: "Private garden", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(mandatory.getByRole("button", { name: "Maintenance complaints", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preferences.getByRole("button", { name: "Swimming pool", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preferences.getByRole("button", { name: "Fibre ready", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // Required amenities cannot be selected as preferences
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toBeDisabled();

    // The map-radius area resolved from the brief is shown as a search area
    await expect(page.getByRole("list", { name: "Selected search areas" })).toContainText("Within 10 km of Midrand");

    // User edits before confirming
    await page.locator("#profile-name").fill("Midrand 2-bed AI");
    await page.getByRole("button", { name: /Confirm & save profile/ }).click();
    await page.waitForURL("**/dashboard?created=*");

    await expect(page.getByText("“Midrand 2-bed AI” is saved.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Midrand 2-bed AI" })).toBeVisible();

    // Edit and persist
    await page.getByRole("link", { name: "Edit profile" }).first().click();
    await page.waitForURL("**/dashboard/profiles/*");
    await expect(page.getByRole("heading", { name: "Midrand 2-bed AI" })).toBeVisible();
    await expect(page.locator("#budget")).toHaveValue("11 000");
    await page.locator("#budget").fill("12500");
    await page.getByRole("button", { name: /Save changes/ }).click();
    await expect(page.getByText("Profile updated")).toBeVisible();

    await page.reload();
    await expect(page.locator("#budget")).toHaveValue("12 500");
    await expect(page.getByRole("heading", { name: "Midrand 2-bed AI" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Midrand 2-bed AI/ }).first()).toContainText("R12 500 / month");

    // Criteria summary on search results reflects the saved mandatory criteria
    await page.getByRole("link", { name: "Search results" }).first().click();
    await page.waitForURL("**/dashboard/search");
    await expect(page.getByText("R12 500").first()).toBeVisible();
    await expect(page.getByText("Balcony", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Maintenance complaints", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Listings collected for your search" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources & coverage" })).toBeVisible();

    // Delete with confirmation
    await page
      .getByRole("link", { name: /Midrand 2-bed AI/ })
      .first()
      .click();
    await page.waitForURL("**/dashboard/profiles/*");
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Delete profile/ }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("heading", { name: "What does your next home look like?" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Midrand 2-bed AI" })).toHaveCount(0);
  });

  test("incomplete AI draft asks for missing required fields before saving", async ({ page }) => {
    await registerUser(page, "draft");
    await page.goto("/dashboard/profiles/new");
    await page.locator("#brief").fill("Somewhere nice in Nowhereville, not sure about budget yet, one bedroom please.");

    await mockParse(page, () => buildIncompleteFixture());
    await page.getByRole("button", { name: /Interpret with AI/ }).click();
    await expect(page.getByRole("heading", { name: /Here's what we understood/ })).toBeVisible();

    // Missing / unresolved inputs are flagged instead of being invented
    await expect(page.getByText("A few things still need your input before saving")).toBeVisible();
    await expect(page.getByText(/We couldn't match/).first()).toBeVisible();
    await expect(page.getByText("What is your maximum monthly budget?")).toBeVisible();

    // Saving is blocked until the gaps are filled
    await page.getByRole("button", { name: /Confirm & save profile/ }).click();
    await expect(page.getByText(/Please fix \d+ fields? before saving/)).toBeVisible();
    await page.waitForURL("**/dashboard/profiles/new");
  });

  test("form mode: validation, mandatory vs preferences, location picker and map radius", async ({ page }) => {
    await registerUser(page, "form");
    await page.goto("/dashboard/profiles/new?mode=form");
    await expect(page.locator("#profile-name")).toBeVisible();

    // Empty submit is blocked with inline errors
    await page.getByRole("button", { name: /Save search profile/ }).click();
    await expect(page.getByText(/Please fix 2 fields before saving/)).toBeVisible();
    await expect(page.getByText("Add at least one search area").first()).toBeVisible();
    await expect(page.getByText("Set a maximum monthly budget").first()).toBeVisible();

    await page.locator("#profile-name").fill("Centurion townhouse search");
    await page.locator("#budget").fill("9500");

    // Quick location search
    await page.getByLabel("Search South African locations").fill("Centurion");
    await page.locator('[role="listbox"] button').filter({ hasText: "Centurion, Gauteng" }).first().click();
    const areas = page.getByRole("list", { name: "Selected search areas" });
    await expect(areas).toContainText("Centurion, Gauteng");

    // Mandatory vs preferences: the same amenity can never be in both
    const mandatory = section(page, "Mandatory criteria");
    const preferences = section(page, "Preferences");
    await mandatory.getByRole("button", { name: "Balcony", exact: true }).click();
    await expect(mandatory.getByRole("button", { name: "Balcony", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toBeDisabled();

    await mandatory.getByRole("button", { name: "Balcony", exact: true }).click();
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toBeEnabled();
    await preferences.getByRole("button", { name: "Balcony", exact: true }).click();
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Marking a preference as mandatory moves it out of preferences (mandatory wins)
    await mandatory.getByRole("button", { name: "Balcony", exact: true }).click();
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(preferences.getByRole("button", { name: "Balcony", exact: true })).toBeDisabled();

    await mandatory.getByRole("button", { name: "Backup power / inverter", exact: true }).click();
    await mandatory.getByRole("button", { name: "Maintenance complaints", exact: true }).click();
    await preferences.getByRole("button", { name: "Swimming pool", exact: true }).click();
    await page.getByRole("button", { name: "Townhouse", exact: true }).click();
    await page.getByRole("group", { name: "Minimum bedrooms" }).getByRole("button", { name: "2", exact: true }).click();
    await page
      .getByRole("group", { name: "Minimum bathrooms" })
      .getByRole("button", { name: "1.5", exact: true })
      .click();
    await page.locator("#move-in").fill("2027-02-01");

    // Map radius area via "jump to place"
    await page.getByRole("tab", { name: "Map radius" }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.getByLabel("Jump the map to a place").fill("Soweto");
    await page.locator('[role="listbox"] button').filter({ hasText: "Soweto, Gauteng" }).first().click();
    await expect(page.getByText("Within 10 km of Soweto").first()).toBeVisible();
    await page.getByRole("button", { name: /Add map area/ }).click();
    await expect(areas).toContainText("Within 10 km of Soweto");

    await page.getByRole("button", { name: /Save search profile/ }).click();
    await page.waitForURL("**/dashboard?created=*");
    await expect(page.getByText("“Centurion townhouse search” is saved.")).toBeVisible();

    const card = page.locator("article").filter({ hasText: "Centurion townhouse search" }).first();
    await expect(card).toContainText("R9 500");
    await expect(card).toContainText("Centurion, Gauteng");
    await expect(card).toContainText("Within 10 km of Soweto");
    await expect(page.getByRole("link", { name: /Centurion townhouse search/ }).first()).toContainText(
      "R9 500 / month",
    );
  });

  test("GraphQL API: health, validation and per-user profile privacy", async ({ request }) => {
    const graphql = async (
      query: string,
      variables: Record<string, unknown> = {},
      token?: string,
    ): Promise<GraphQLResult> => {
      const response = await request.post(`${API_URL}/graphql`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        data: { query, variables },
      });
      expect(response.status()).toBe(200);
      return (await response.json()) as GraphQLResult;
    };

    // Health is exposed through GraphQL as well
    const health = await graphql(`
      query Health {
        health {
          status
          database
          llm
          version
          time
        }
      }
    `);
    expect(health.errors).toBeUndefined();
    expect(health.data?.health?.database).toBe("ok");

    const register = async (prefix: string) => {
      const result = await graphql(
        `
          mutation Register($input: RegisterInput!) {
            register(input: $input) {
              token
              user {
                id
                email
              }
            }
          }
        `,
        { input: { name: "API Tenant", email: uniqueEmail(prefix), password: PASSWORD } },
      );
      expect(result.errors).toBeUndefined();
      return result.data?.register?.token ?? "";
    };
    const tokenA = await register("api-a");
    const tokenB = await register("api-b");

    const payload = {
      name: "Private profile",
      areas: [
        {
          kind: "province",
          label: "Gauteng",
          provinceCode: "GP",
          latitude: -26.27,
          longitude: 27.9,
        },
      ],
      budgetMaxZar: 10000,
      bedroomsMin: 1,
      bathroomsMin: 0,
      propertyTypes: [],
      requiredAmenities: [],
      preferredAmenities: [],
      dealbreakers: [],
    };

    const createMutation = `mutation Create($input: SearchProfileInput!) { createSearchProfile(input: $input) { id name budgetMaxZar areas { label } } }`;
    const created = await graphql(createMutation, { input: payload }, tokenA);
    expect(created.errors).toBeUndefined();
    const id = created.data?.createSearchProfile?.id ?? "";

    // Unauthenticated access is rejected
    const unauth = await graphql(`
      query {
        searchProfiles {
          id
        }
      }
    `);
    expect(unauth.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");

    // Another user cannot read, update, delete or list it
    const readB = await graphql(
      `
        query Profile($id: ID!) {
          searchProfile(id: $id) {
            id
          }
        }
      `,
      { id },
      tokenB,
    );
    expect(readB.errors?.[0]?.extensions?.code).toBe("NOT_FOUND");
    const updateB = await graphql(
      `
        mutation Update($id: ID!, $input: SearchProfileInput!) {
          updateSearchProfile(id: $id, input: $input) {
            id
          }
        }
      `,
      { id, input: { ...payload, name: "Hijacked" } },
      tokenB,
    );
    expect(updateB.errors?.[0]?.extensions?.code).toBe("NOT_FOUND");
    const deleteB = await graphql(
      `
        mutation Delete($id: ID!) {
          deleteSearchProfile(id: $id) {
            ok
            id
          }
        }
      `,
      { id },
      tokenB,
    );
    expect(deleteB.errors?.[0]?.extensions?.code).toBe("NOT_FOUND");
    const listB = await graphql(
      `
        query {
          searchProfiles {
            id
          }
        }
      `,
      {},
      tokenB,
    );
    expect(listB.data?.searchProfiles).toEqual([]);

    // The owner can still read it
    const own = await graphql(
      `
        query Profile($id: ID!) {
          searchProfile(id: $id) {
            id
            name
            budgetMaxZar
          }
        }
      `,
      { id },
      tokenA,
    );
    expect(own.errors).toBeUndefined();
    expect(own.data?.searchProfile?.id).toBe(id);

    // Server-side validation rejects invalid payloads with field-level details
    const invalid = await graphql(
      createMutation,
      { input: { ...payload, budgetMaxZar: 10, areas: [], requiredAmenities: ["pool"], preferredAmenities: ["pool"] } },
      tokenA,
    );
    expect(invalid.errors?.[0]?.extensions?.code).toBe("BAD_USER_INPUT");
    expect(invalid.errors?.[0]?.extensions?.fields?.areas).toBeTruthy();
    expect(invalid.errors?.[0]?.extensions?.fields?.budgetMaxZar).toBeTruthy();

    // Logout revokes the session token
    const logout = await graphql(
      `
        mutation {
          logout {
            ok
          }
        }
      `,
      {},
      tokenA,
    );
    expect(logout.errors).toBeUndefined();
    const afterLogout = await graphql(
      `
        query {
          me {
            id
          }
        }
      `,
      {},
      tokenA,
    );
    expect(afterLogout.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");
  });

  test("Phase 2: collector imports both mock platforms into one normalised result set", async ({ request }) => {
    const graphql = async (
      query: string,
      variables: Record<string, unknown> = {},
      token?: string,
    ): Promise<GraphQLResult> => {
      const response = await request.post(`${API_URL}/graphql`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        data: { query, variables },
      });
      expect(response.status()).toBe(200);
      return (await response.json()) as GraphQLResult;
    };

    const registration = await graphql(
      `
        mutation Register($input: RegisterInput!) {
          register(input: $input) {
            token
          }
        }
      `,
      { input: { name: "Phase Two API", email: uniqueEmail("phase2-api"), password: PASSWORD } },
    );
    const token = registration.data?.register?.token ?? "";
    expect(token).not.toBe("");

    const created = await graphql(
      `
        mutation Create($input: SearchProfileInput!) {
          createSearchProfile(input: $input) {
            id
            name
          }
        }
      `,
      {
        input: {
          name: "Midrand 2-bed collector test",
          areas: [
            {
              kind: "map_area",
              label: "Within 10 km of Midrand",
              provinceCode: "GP",
              municipality: "City of Johannesburg",
              city: "Midrand",
              latitude: -25.9793,
              longitude: 28.0529,
              radiusKm: 10,
            },
          ],
          budgetMaxZar: 11000,
          bedroomsMin: 2,
          bathroomsMin: 0,
          propertyTypes: ["apartment", "townhouse", "cottage"],
          requiredAmenities: [],
          preferredAmenities: [],
          dealbreakers: [],
        },
      },
      token,
    );
    expect(created.errors).toBeUndefined();
    const profileId = created.data?.createSearchProfile?.id ?? "";
    expect(profileId).not.toBe("");

    // Full refresh collects from every configured source adapter.
    const refreshed = await graphql(
      `
        mutation {
          refreshListings(mode: "full") {
            status
            totalNew
            totalUpdated
            totalUnchanged
            totalRemoved
            runs {
              source
              status
              listingsFetched
              listingsNew
              listingsUpdated
              listingsUnchanged
              errorMessage
            }
          }
        }
      `,
      {},
      token,
    );
    expect(refreshed.errors).toBeUndefined();
    expect(refreshed.data?.refreshListings?.status).toBe("success");
    const runs = refreshed.data?.refreshListings?.runs ?? [];
    expect(runs.map((run) => run.source).sort()).toEqual(["property_portal", "video_content_app"]);
    for (const run of runs) {
      expect(run.status).toBe("success");
      expect(run.listingsFetched).toBeGreaterThan(0);
      expect(run.errorMessage).toBeNull();
    }

    // One unified result set for the Midrand profile, containing both sources and the cross-source duplicate.
    const result = await graphql(
      `
        query ($input: ListingsQueryInput) {
          listings(input: $input) {
            total
            sourcesIncluded
            coverageNotes
            listings {
              id
              source
              sourceListingId
              sourceUrl
              title
              priceZar
              videoUrl
              firstSeenAt
              lastCheckedAt
              provenance {
                field
                sourceField
                sourceUrl
              }
              location {
                provinceCode
                city
                suburb
              }
            }
          }
        }
      `,
      { input: { profileId, pageSize: 20 } },
      token,
    );
    expect(result.errors).toBeUndefined();
    const page = result.data?.listings;
    expect(page?.total).toBeGreaterThanOrEqual(3);
    expect(page?.sourcesIncluded.slice().sort()).toEqual(["property_portal", "video_content_app"]);
    expect(page?.coverageNotes.length).toBeGreaterThan(0);

    const portalMidrand = page?.listings.find(
      (listing) => listing.source === "property_portal" && listing.sourceListingId === "PP-1001",
    );
    const videoMidrand = page?.listings.find(
      (listing) => listing.source === "video_content_app" && listing.sourceListingId === "RT-001",
    );
    expect(portalMidrand).toBeDefined();
    expect(videoMidrand).toBeDefined();
    expect(portalMidrand?.priceZar).toBe(10900);
    expect(videoMidrand?.priceZar).toBe(10900);
    expect(portalMidrand?.title).toBe("Modern 2-Bed Apartment with Balcony in Midrand");
    expect(portalMidrand?.sourceUrl).toContain("/listing/PP-1001");
    expect(videoMidrand?.sourceUrl).toContain("/video/RT-001");
    expect(videoMidrand?.videoUrl).toContain("/videos/midrand-2-bed.mp4");
    expect(
      portalMidrand?.provenance.some((entry) => entry.field === "priceZar" && entry.sourceField === "priceZar"),
    ).toBe(true);
    expect(
      videoMidrand?.provenance.some((entry) => entry.field === "priceZar" && entry.sourceField === "onScreenText[2]"),
    ).toBe(true);
    expect(new Date(portalMidrand!.lastCheckedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(portalMidrand!.firstSeenAt).getTime() - 1000,
    );

    // All listings include video-only apartments (RT-005..RT-007 are not on the property portal).
    const all = await graphql(
      `
        {
          listings(input: { pageSize: 50 }) {
            total
            listings {
              source
              sourceListingId
            }
          }
        }
      `,
      {},
      token,
    );
    expect(all.data?.listings?.total).toBeGreaterThanOrEqual(33);
    expect(
      all.data?.listings?.listings.some(
        (listing) => listing.source === "video_content_app" && listing.sourceListingId === "RT-005",
      ),
    ).toBe(true);
    expect(
      all.data?.listings?.listings.some(
        (listing) => listing.source === "property_portal" && listing.sourceListingId === "PP-1001",
      ),
    ).toBe(true);

    // Incremental refresh immediately after a full run finds nothing new or changed.
    const incremental = await graphql(
      `
        mutation {
          refreshListings(mode: "incremental") {
            status
            totalNew
            totalUpdated
            totalUnchanged
            runs {
              source
              status
              listingsFetched
              listingsNew
              listingsUpdated
              listingsUnchanged
            }
          }
        }
      `,
      {},
      token,
    );
    expect(incremental.errors).toBeUndefined();
    expect(incremental.data?.refreshListings?.status).toBe("success");
    expect(incremental.data?.refreshListings?.totalNew).toBe(0);
    expect(incremental.data?.refreshListings?.totalUpdated).toBe(0);

    // Source status reports active counts and coverage gaps for both platforms.
    const sources = await graphql(
      `
        {
          listingSources {
            source
            displayName
            activeListings
            gaps
            lastRun {
              status
              errorMessage
            }
          }
        }
      `,
      {},
      token,
    );
    expect(sources.errors).toBeUndefined();
    expect(sources.data?.listingSources?.length).toBe(2);
    for (const source of sources.data?.listingSources ?? []) {
      expect(source.activeListings).toBeGreaterThan(0);
      expect(source.gaps.length).toBeGreaterThan(0);
      expect(source.lastRun?.status).toBe("success");
    }
  });

  test("Phase 2: search results UI shows listings from both sources and refreshes", async ({ page, request }) => {
    const email = uniqueEmail("phase2-ui");
    const registerResponse = await request.post(`${API_URL}/graphql`, {
      data: {
        query: `mutation Register($input: RegisterInput!) { register(input: $input) { token } }`,
        variables: { input: { name: "Phase Two UI", email, password: PASSWORD } },
      },
    });
    const token = ((await registerResponse.json()) as { data: { register: { token: string } } }).data.register.token;
    const createResponse = await request.post(`${API_URL}/graphql`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        query: `mutation Create($input: SearchProfileInput!) { createSearchProfile(input: $input) { id } }`,
        variables: {
          input: {
            name: "Midrand 2-bed UI",
            areas: [
              {
                kind: "map_area",
                label: "Within 10 km of Midrand",
                provinceCode: "GP",
                municipality: "City of Johannesburg",
                city: "Midrand",
                latitude: -25.9793,
                longitude: 28.0529,
                radiusKm: 10,
              },
            ],
            budgetMaxZar: 11000,
            bedroomsMin: 2,
            bathroomsMin: 0,
            propertyTypes: ["apartment", "townhouse", "cottage"],
            requiredAmenities: [],
            preferredAmenities: [],
            dealbreakers: [],
          },
        },
      },
    });
    const profileId = ((await createResponse.json()) as { data: { createSearchProfile: { id: string } } }).data
      .createSearchProfile.id;

    await page.goto("/login");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/dashboard");
    await page.goto(`/dashboard/search?profile=${profileId}`, { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Listings collected for your search" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources & coverage" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "3 listings in your areas & budget" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Modern 2-Bed Apartment with Balcony in Midrand" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "2-Bed Apartment in Midrand" })).toBeVisible();
    await expect(page.getByText("Rental Property (mock)").first()).toBeVisible();
    await expect(page.getByText("RentTok (mock)").first()).toBeVisible();

    const viewListing = page.getByRole("link", { name: /View listing/ }).first();
    await expect(viewListing).toHaveAttribute("href", /\/listing\/PP-/);
    const watchTour = page.getByRole("link", { name: /Watch tour/ }).first();
    await expect(watchTour).toHaveAttribute("href", /\/video\/RT-001$/);

    // Coverage gaps are disclosed for each source.
    await page
      .getByText(/Coverage & gaps/)
      .first()
      .click();
    await expect(page.getByText("Known gaps").first()).toBeVisible();

    // Refreshing through the UI runs the collector and reloads results.
    await page.getByRole("button", { name: "Refresh listings" }).click();
    await expect(page.getByText("Listings refreshed").or(page.getByText("Listings refreshed")).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "3 listings in your areas & budget" })).toBeVisible();
  });

  test("mobile layout: drawer navigation and no horizontal overflow", async ({ page }) => {
    await registerUser(page, "mobile");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("link", { name: "Shortlist" }).click();
    await page.waitForURL("**/dashboard/shortlist");
    await expect(page.getByRole("heading", { name: "Properties worth a closer look" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Close navigation" })).toHaveCount(0);

    await page.goto("/dashboard/profiles/new");
    await expect(page.locator("#brief")).toBeVisible();
    const overflowNew = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowNew).toBeLessThanOrEqual(1);
  });

  test("live LLM parsing (optional)", async ({ page }) => {
    test.skip(process.env.RUN_LIVE_LLM !== "1", "Set RUN_LIVE_LLM=1 to exercise the real Fireworks LLM");
    test.setTimeout(150_000);
    await registerUser(page, "live");
    await page.goto("/dashboard/profiles/new");
    await page.getByRole("button", { name: /Midrand · 2-bed · R11 000/ }).click();
    await page.getByRole("button", { name: /Interpret with AI/ }).click();
    await expect(page.getByRole("heading", { name: /Here's what we understood/ })).toBeVisible({ timeout: 90_000 });

    const mandatory = section(page, "Mandatory criteria");
    await expect(mandatory.getByRole("button", { name: "Balcony", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(mandatory.getByRole("button", { name: "Maintenance complaints", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("list", { name: "Selected search areas" })).toContainText("Within 10 km of Midrand");
    await expect(page.locator("#budget")).toHaveValue("11 000");

    await page.locator("#profile-name").fill("Live AI Midrand");
    await page.getByRole("button", { name: /Confirm & save profile/ }).click();
    await page.waitForURL("**/dashboard?created=*");
    await expect(page.getByText("“Live AI Midrand” is saved.")).toBeVisible();
  });
});
