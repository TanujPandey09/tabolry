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
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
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
        name: "Live Orders",
        short_name: "Orders",
        description: "Open live table orders and kitchen display",
        url: "/dashboard/orders",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Menu Management",
        short_name: "Menu",
        description: "Edit dishes, prices, and availability",
        url: "/dashboard/menu",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Tables & QR Codes",
        short_name: "Tables",
        description: "Manage dining tables and printable QR codes",
        url: "/dashboard/tables",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
