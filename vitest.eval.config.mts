// AI quality eval: runs real Gemini calls against hand-written cases.
// Usage: npm run ai:eval   (needs GEMINI_API_KEY in .env; ~15 free-tier calls)
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import base from "./vitest.config.mts";

export default defineConfig({
  resolve: base.resolve,
  test: {
    environment: "node",
    include: ["tests/ai-eval/**/*.eval.ts"],
    env: { ...loadEnv("", process.cwd(), ""), NODE_ENV: "test" },
    testTimeout: 120_000,
    fileParallelism: false,
    reporters: ["verbose"],
  },
});
