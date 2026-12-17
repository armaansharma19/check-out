import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves this project from /check-out/.
  // Local development and preview use the root path.
  base: process.env.GITHUB_PAGES === "true" ? "/check-out/" : "/",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
}));
