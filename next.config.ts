import type { NextConfig } from "next";

/**
 * MyMoney versi STATIS.
 * `npm run build` menghasilkan folder `out/` berisi HTML, CSS, dan JS biasa
 * yang bisa di-upload ke hosting statis mana pun (GitHub Pages, Cloudflare Pages, Netlify).
 * Tidak ada server Node.js yang berjalan: semua data diambil langsung dari Supabase oleh browser.
 *
 * NEXT_PUBLIC_BASE_PATH:
 *  - GitHub Pages proyek (https://user.github.io/mymoney/) → "/mymoney"
 *  - Domain sendiri / Cloudflare Pages / Netlify          → kosongkan
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true, // /beranda → /beranda/index.html (cocok untuk semua hosting statis)
  basePath,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
