import path from "node:path";
import { fileURLToPath } from "node:url";
import { eq, sql } from "drizzle-orm";
import { createDatabaseClient, searchProfileAreas, searchProfiles, users } from "@rentlens/db";
import { hashPassword } from "./auth/password.js";

const here = path.dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(path.resolve(here, "../../../.env"));
} catch {
  // ignore
}

const DEMO_EMAIL = "demo@rentlens.co.za";
const DEMO_PASSWORD = "RentLens2026";
const DEMO_NAME = "Demo Tenant";

async function main() {
  const databaseUrl = process.env.DATABASE_URL ?? "postgres://rentlens:rentlens@localhost:5432/rentlens";
  const { db, pool } = createDatabaseClient(databaseUrl);
  try {
    const existing = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${DEMO_EMAIL}`)
      .limit(1);
    let userId = existing[0]?.id;
    if (!userId) {
      const passwordHash = await hashPassword(DEMO_PASSWORD);
      const [row] = await db
        .insert(users)
        .values({ email: DEMO_EMAIL, name: DEMO_NAME, passwordHash })
        .returning({ id: users.id });
      userId = row.id;
      console.log(`Created demo user ${DEMO_EMAIL} (password: ${DEMO_PASSWORD})`);
    } else {
      console.log(`Demo user ${DEMO_EMAIL} already exists`);
    }

    const profiles = await db.select().from(searchProfiles).where(eq(searchProfiles.userId, userId));
    if (profiles.length === 0) {
      const [profile] = await db
        .insert(searchProfiles)
        .values({
          userId,
          name: "Midrand 2-bed under R11 000",
          description:
            "Find me a two-bedroom apartment or townhouse within 10 km of Midrand, below R11,000 per month. It must have a balcony or private garden and good security. Avoid complexes with recurring maintenance or water-supply complaints.",
          budgetMaxCents: 1_100_000,
          bedroomsMin: 2,
          bedroomsMax: 2,
          bathroomsMin: 1,
          bathroomsMax: null,
          propertyTypes: ["apartment", "townhouse"],
          moveInDate: "2027-03-01",
          requiredAmenities: ["balcony", "private_garden", "secure_complex"],
          preferredAmenities: ["pool", "fibre_ready", "backup_power"],
          dealbreakers: [
            { code: "concern:maintenance", label: "Maintenance complaints", kind: "concern" },
            { code: "concern:water_supply", label: "Water-supply complaints", kind: "concern" },
          ],
        })
        .returning();
      await db.insert(searchProfileAreas).values([
        {
          profileId: profile.id,
          position: 0,
          kind: "map_area",
          label: "Within 10 km of Midrand",
          provinceCode: "GP",
          municipality: "City of Johannesburg",
          city: "Midrand",
          suburb: null,
          latitude: -25.9793,
          longitude: 28.0529,
          radiusKm: 10,
          location: sql`ST_SetSRID(ST_MakePoint(28.0529, -25.9793), 4326)::geography`,
        },
      ]);
      console.log("Seeded sample search profile");
    } else {
      console.log("Demo user already has search profiles");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
