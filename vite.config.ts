import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
  root: "web",
  plugins: [react(), tailwind()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    proxy: { "/api": "http://localhost:4280", "/ws": { target: "ws://localhost:4280", ws: true } },
  },
});
