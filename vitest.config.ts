import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  /*
   * The build stamp the kit's asset URLs carry (see vite.config.ts). Vitest
   * does not read that config, so without this the root route throws
   * "__BUILD_ID__ is not defined" the moment a test touches the route tree.
   * The value is irrelevant here; only its existence is.
   */
  define: { __BUILD_ID__: JSON.stringify("test") },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
