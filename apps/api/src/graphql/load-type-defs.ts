import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT_FILE = "root.graphql";

/**
 * Load all GraphQL SDL files from the schema directory (one file per service:
 * auth.graphql, health.graphql, search-profiles.graphql, plus root.graphql for
 * the base operation types) and concatenate them into a single typeDefs string.
 */
export function loadTypeDefs(schemaDir: string = path.join(here, "schema")): string {
  const files = fs
    .readdirSync(schemaDir)
    .filter((file) => file.endsWith(".graphql"))
    .sort((a, b) => {
      if (a === ROOT_FILE) return -1;
      if (b === ROOT_FILE) return 1;
      return a.localeCompare(b);
    });

  if (files.length === 0) {
    throw new Error(`No .graphql SDL files found in ${schemaDir}`);
  }

  return files
    .map((file) => `# ---- ${file} ----\n${fs.readFileSync(path.join(schemaDir, file), "utf8").trim()}`)
    .join("\n\n");
}
