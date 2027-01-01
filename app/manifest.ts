import type { MetadataRoute } from "next";
import { getAppDescription, getAppName } from "config/appName";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#FDF8F0",
    categories: ["finance", "lifestyle", "productivity"],
    description: getAppDescription(),
    display: "standalone",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        purpose: "maskable",
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    name: getAppName(),
    orientation: "portrait",
    scope: "/",
    short_name: getAppName(),
    start_url: "/",
    theme_color: "#FDF8F0",
  };
}
