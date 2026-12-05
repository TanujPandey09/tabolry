import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Tablory — Restaurant QR Menus & Live Orders",
    short_name: "Tablory",
    description:
      "Digital QR menus, live table ordering, kitchen display, and direct merchant UPI payments for Indian restaurants.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#FAF8F5",
    theme_color: "#FAF8F5",
    categories: ["business", "food", "productivity"],
    icons: [
      {
        src: "/assets/favicon.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/assets/favicon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/assets/favicon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
