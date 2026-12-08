// Vite settings for the Lab Fahmi website.
// The engine imports the JSON data straight from ../python/data, so Vite may read the parent folder.
// In development, /api/... goes to `npx wrangler pages dev` (the Cloudflare functions) on port 8790.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    fs: { allow: [".."] },
    proxy: { "/api": "http://127.0.0.1:8790" },
  },
});
