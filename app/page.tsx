"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Halaman awal: langsung ke Beranda (penjaga login akan mengarahkan ke /login bila perlu)
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/beranda");
  }, [router]);
  return null;
}
