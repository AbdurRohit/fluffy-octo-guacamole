import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Architecture rule: ALL database access lives under supabase/.
  // App code must go through supabase/queries/*, never the raw client.
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@supabase/supabase-js",
              message: "Database access belongs in supabase/queries/*. Import a query function from '@db/queries/...' instead.",
            },
          ],
          patterns: [
            {
              group: ["@db/client", "@db/seed/*"],
              message: "App code must use '@db/queries/*', not the raw Supabase client or seed data.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "supabase/.temp/**",
  ]),
]);

export default eslintConfig;
