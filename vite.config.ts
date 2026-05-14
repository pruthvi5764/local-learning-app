import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const devServerHost = process.env.VITE_DEV_HOST ?? "localhost";
const devServerPort = Number(process.env.VITE_DEV_PORT ?? 5173);
const hmrHost = process.env.VITE_HMR_HOST ?? devServerHost;
const hmrPort = Number(process.env.VITE_HMR_PORT ?? devServerPort);
const hmrProtocol = process.env.VITE_HMR_PROTOCOL === "wss" ? "wss" : "ws";

export default defineConfig({
  plugins: [react()],
  // CAPACITOR: base must be './' so assets load correctly inside Android WebView
  base: './',
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react-router", "react-router-dom", "react-helmet-async"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "react-router", "react-router-dom", "react-helmet-async"],
  },
  server: {
    host: devServerHost,
    port: devServerPort,
    strictPort: true,
    hmr: {
      protocol: hmrProtocol,
      host: hmrHost,
      port: hmrPort,
      clientPort: hmrPort,
      timeout: 120000,
    },
    proxy: {
      "/api/openai": {
        target: "https://api.openai.com/v1",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/openai/, ""),
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // Reverting to default chunking to avoid initialization conflicts
      },
    },
  },
})
