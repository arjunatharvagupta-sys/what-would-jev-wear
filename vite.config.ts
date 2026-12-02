import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Dev-time bridge: browser -> same-origin /ask -> api.typesafe.ai.
      // Mirrors here.now's production proxy (.herenow/proxy.json), so dev and
      // deployed use the identical relative endpoint.
      "/ask": {
        target: "https://api.typesafe.ai",
        changeOrigin: true,
        secure: true,
        rewrite: () => "/v1/systemone",
      },
      // Legacy path, kept so anything still calling /api keeps working.
      "/api": {
        target: "https://api.typesafe.ai",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  build: {
    target: "es2022",
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globals: false,
  },
});
