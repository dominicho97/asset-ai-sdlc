import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": process.env.ACCOUNTABLE_API_URL || "http://127.0.0.1:8000",
    },
  },
  test: {
    // Keep jsdom and coverage workers from exhausting hosted runners during startup.
    maxWorkers: process.env.CI ? 2 : undefined,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.*", "src/test/**"],
      thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
