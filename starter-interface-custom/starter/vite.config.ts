import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// En dev, Vite sert l'interface sur 5173 et relaie /api vers le serveur Hono (8787).
// Le navigateur ne parle jamais à Hermes : seulement à /api.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
    // Jamais de fichier inliné en data: (polices comprises) : la CSP n'autorise que 'self'.
    assetsInlineLimit: 0,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: false },
    },
  },
});
