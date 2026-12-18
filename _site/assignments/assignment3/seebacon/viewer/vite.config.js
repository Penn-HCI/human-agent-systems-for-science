import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api requests go to viewer/server.py.
export default defineConfig({
  plugins: [react()],
  // A fixed port, since server.py only accepts POSTs from this page's origin (APP_ORIGINS).
  server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: { "/api": "http://127.0.0.1:8765" } },
});
