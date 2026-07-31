/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
    css: true,
    // Force the local (no-Supabase) repo during tests regardless of what
    // real credentials are set in the surrounding environment (e.g.
    // Vercel's Production env vars are visible to every build step,
    // including this one) — the suite is written and verified against
    // the local fallback, not a live backend, and must behave the same
    // way everywhere it runs.
    env: {
      VITE_SUPABASE_URL: "",
      VITE_SUPABASE_ANON_KEY: "",
    },
  },
});
