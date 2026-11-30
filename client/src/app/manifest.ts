import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WhatsApp Clone",
    short_name: "WhatsApp",
    description: "Real-time messaging, voice notes, and WebRTC audio/video calling",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#111b21",
    theme_color: "#202c33",
    icons: [
      {
        src: "/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
