import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// Membuat MyMoney bisa di-"Install" / "Tambahkan ke Layar Utama" di HP & PC
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyMoney — Keuangan Pribadi",
    short_name: "MyMoney",
    description: "Kelola keuangan pribadi dengan mudah",
    start_url: `${BASE}/beranda/`,
    scope: `${BASE}/`,
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#047857",
    icons: [
      { src: `${BASE}/icon.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
  };
}
