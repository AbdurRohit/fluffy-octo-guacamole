import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@db\/(.*)$/, replacement: r("./supabase/$1") },
      { find: /^@\/(.*)$/, replacement: r("./src/$1") },
      // `server-only` throws outside the React server runtime; tests run in plain Node.
      { find: "server-only", replacement: r("./tests/support/empty.ts") },
    ],
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    // .env values (Supabase keys) for the integration tests. Unit tests never
    // reach the network: they swap the Gemini transport for a fake.
    env: { ...loadEnv("", process.cwd(), ""), NODE_ENV: "test" },
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Integration tests share one database; run files one at a time.
    fileParallelism: false,
  },
});
