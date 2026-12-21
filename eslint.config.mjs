import js from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import globals from "globals";
import tseslint from "typescript-eslint";

const WEB_FILES = ["apps/web/**/*.{js,jsx,mjs,cjs,ts,tsx}"];

/**
 * eslint-config-next ships unscoped flat configs (they match every file in the
 * repo). Restrict them to apps/web so the API and shared packages are linted
 * with the plain TypeScript rules only.
 */
function scopeNextConfigs(configs) {
  return configs.map((config) => ({
    ...config,
    files: (config.files ?? WEB_FILES).map((pattern) => pattern.replace(/^\*\*\//, "apps/web/")),
  }));
}

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/dist/**",
    "**/out/**",
    "**/coverage/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/blob-report/**",
    "packages/shared/src/data/sa-locations.ts",
    "packages/shared/scripts/data/**",
    "apps/api/src/graphql/generated/**",
    "apps/web/next-env.d.ts",
    "apps/web/AGENTS.md",
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-explicit-any": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
    },
  },
  ...scopeNextConfigs(nextVitals),
  ...scopeNextConfigs(nextTs),
  {
    files: WEB_FILES,
    rules: {
      // Apostrophes and quotes in JSX copy are intentional and escaped where required.
      "react/no-unescaped-entities": "off",
      // App Router project (no pages/ directory); the rule looks for a pages dir at the repo root.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  // Disables formatting rules that conflict with Prettier and reports
  // formatting differences through the `prettier/prettier` ESLint rule.
  prettierRecommended,
  {
    name: "rentlens/prettier-warnings",
    rules: {
      // Formatting differences are advisory in the editor / lint output;
      // `pnpm format:check` remains the strict formatting gate.
      "prettier/prettier": "warn",
    },
  },
]);
