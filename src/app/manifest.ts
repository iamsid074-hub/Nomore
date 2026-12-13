import type { MetadataRoute } from "next";

type ManifestWithShareTarget = MetadataRoute.Manifest & {
  share_target?: {
    action: string;
    method: "POST" | "GET";
    enctype?: string;
    params: {
      title?: string;
      text?: string;
      url?: string;
      files?: Array<{
        name: string;
        accept: string[];
      }>;
    };
  };
};

export default function manifest(): ManifestWithShareTarget {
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
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [
          {
            name: "media",
            accept: [
              "image/*",
              "video/*",
              "application/pdf",
              ".jpg",
              ".jpeg",
              ".png",
              ".webp",
              ".gif",
              ".heic",
              ".heif",
              ".mp4",
              ".mov",
              ".webm",
              ".pdf",
            ],
          },
        ],
      },
    },
  };
}
