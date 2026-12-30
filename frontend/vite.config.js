import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("error", (_err, _req, res) => {
            if (!res || res.headersSent) return;
            res.writeHead(503, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                message:
                  "Laravel API server is not running on http://127.0.0.1:8000. Start it with: cd backend && php artisan serve",
              }),
            );
          });
        },
      },
    },
  },
});
