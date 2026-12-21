import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const here = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(here, "../../../.env");
try {
  process.loadEnvFile(envPath);
} catch {
  // environment variables may already be provided by the shell / CI
}

const connectionString = process.env.DATABASE_URL ?? "postgres://rentlens:rentlens@localhost:5432/rentlens";
const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 15_000 });

async function main() {
  try {
    await pool.query("select 1");
  } catch (error) {
    console.error(`Cannot reach PostgreSQL at ${connectionString.replace(/:[^:@/]+@/, ":***@")}`);
    console.error("Is the database running? Try: pnpm db:up");
    throw error;
  }
  const db = drizzle(pool);
  const migrationsFolder = path.resolve(here, "../migrations");
  console.log(`Running migrations from ${migrationsFolder} ...`);
  await migrate(db, { migrationsFolder });
  const { rows } = await pool.query<{ extname: string }>(
    "select extname from pg_extension where extname in ('postgis','vector') order by extname",
  );
  console.log(`Migrations complete. Extensions installed: ${rows.map((r) => r.extname).join(", ") || "none"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
