/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  base: "/gofundmeme/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10 MB
      },
      injectRegister: "auto",
      includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png", "logo.svg"],
      manifest: {
        name: "GoFundMeme",
        short_name: "GFM",
        description: "GoFundMeme",
        theme_color: "#121216",
        background_color: "#121216",
        icons: [
          {
            src: "pwa-64x64.png",
            sizes: "64x64",
            type: "image/png",
          },
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
    nodePolyfills(),
  ],
  test: {
    // Dates are shown in the local time zone: pin it, or a test that passes
    // on one machine fails on another (CI runs in UTC).
    env: { TZ: "UTC" },
    coverage: {
      // Every source file, including those no test touches yet: they show
      // up as 0% instead of being left out of the report.
      include: ["src/**/*.{ts,tsx}"],
      // Generated program IDL, type declarations and the entry point.
      exclude: ["src/program/**", "src/**/*.d.ts", "src/main.tsx"],
    },
  },
});
