import type { MetadataRoute } from "next";
import { appDescription, appName } from "config/appName";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#FDF8F0",
    categories: ["finance", "lifestyle", "productivity"],
    description: appDescription,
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
    name: appName,
    orientation: "portrait",
    scope: "/",
    short_name: appName,
    start_url: "/",
    theme_color: "#FDF8F0",
  };
}
