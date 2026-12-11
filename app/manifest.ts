import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Blok M Connect",
    short_name: "Blok M Connect",
    description: "Komunitas Blok M",
    start_url: "/",
    display: "standalone",
    background_color: "#F25C05",
    theme_color: "#F25C05",
    icons: [
      { src: "/brand/app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/brand/app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
