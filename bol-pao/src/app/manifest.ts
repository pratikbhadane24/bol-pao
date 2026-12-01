import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bol Pao",
    short_name: "Bol Pao",
    description: "Daily speech practice in your language",
    start_url: "/",
    display: "standalone",
    background_color: "#F2F7F6",
    theme_color: "#0E7C7B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
