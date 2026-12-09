import Link from "next/link";

// Menjadi 404.html di hasil build statis
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="text-5xl font-extrabold text-brand-700">404</div>
      <p className="text-slate-500">Halaman tidak ditemukan.</p>
      <Link href="/beranda" className="btn-primary">Kembali ke Beranda</Link>
    </div>
  );
}
