import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Nur für `next dev`: erlaubt den Zugriff aus dem lokalen Netzwerk (z. B. Handy im WLAN
  // über http://192.168.x.x:3000). Ohne diese Freigabe blockiert Next.js die Dev-Skripte,
  // die Seite wird nicht interaktiv und lädt deshalb keine Daten. Kein Einfluss auf Produktion.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  images: {
    // Poster kommen direkt in passender Größe vom offiziellen TMDB-CDN (siehe Loader)
    loader: "custom",
    loaderFile: "./src/lib/tmdb-image-loader.ts",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
