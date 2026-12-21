import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Copy the service SDL files next to the compiled JS so `tsc` output in dist/
// remains runnable (the runtime loader reads schema/*.graphql relative to itself).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "src", "graphql", "schema");
const destination = path.join(root, "dist", "graphql", "schema");

fs.mkdirSync(destination, { recursive: true });
const files = fs.readdirSync(source).filter((file) => file.endsWith(".graphql"));
for (const file of files) {
  fs.copyFileSync(path.join(source, file), path.join(destination, file));
}
console.log(`Copied ${files.length} GraphQL SDL files to dist/graphql/schema`);
