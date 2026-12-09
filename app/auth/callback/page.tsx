"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/ui";

/**
 * Tujuan kembali setelah: login Google, klik konfirmasi email, atau klik reset kata sandi.
 * Supabase client otomatis menukar ?code=... menjadi sesi (detectSessionInUrl);
 * getSession() menunggu proses itu selesai, lalu kita arahkan ke halaman tujuan.
 */
export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let next = params.get("next") || "/beranda";
    if (!next.startsWith("/") || next.startsWith("//")) next = "/beranda"; // cegah open-redirect
    const hasCode = params.has("code");
    const hasError = params.has("error") || params.has("error_description");

    (async () => {
      if (hasError) return router.replace("/login?error=1");
      const { data } = await createClient().auth.getSession();
      if (data.session) router.replace(next);
      // Tautan konfirmasi dibuka di browser lain: email tetap terkonfirmasi, tinggal masuk
      else router.replace(hasCode ? "/login?confirmed=1" : "/login?error=1");
    })();
  }, [router]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-sm text-slate-500">
      <Spinner />
      Memproses login...
    </div>
  );
}
