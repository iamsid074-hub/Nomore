import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NOMORE",
    short_name: "NOMORE",
    description:
      "Your gallery deserves a break. Everything personal. One private place.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F7F8FA",
    theme_color: "#F7F8FA",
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
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Photos",
        short_name: "Photos",
        url: "/photos",
      },
      {
        name: "Videos",
        short_name: "Videos",
        url: "/videos",
      },
      {
        name: "Albums",
        short_name: "Albums",
        url: "/albums",
      },
    ],
  };
}
