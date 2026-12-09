"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell, type ShellUser } from "@/components/AppShell";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/**
 * Penjaga halaman aplikasi (pengganti middleware server).
 * Belum login → diarahkan ke /login. Keamanan data tetap dijamin oleh
 * Row Level Security di Supabase, jadi penjaga ini hanya soal tampilan.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<ShellUser | null>(null);

  useEffect(() => {
    const sb = createClient();
    let alive = true;

    async function load() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) {
        router.replace("/login");
        return;
      }
      const u = session.user;
      const { data: profile } = await sb
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", u.id)
        .maybeSingle();
      const meta = u.user_metadata ?? {};
      if (!alive) return;
      setUser({
        name: profile?.full_name || meta.full_name || meta.name || u.email?.split("@")[0] || "Pengguna",
        email: u.email ?? "",
        avatar: profile?.avatar_url || meta.avatar_url || null,
      });
    }

    load();
    // Nama profil diubah di Pengaturan → muat ulang
    const onChange = () => load();
    window.addEventListener("mymoney:changed", onChange);
    // Keluar (di tab ini atau tab lain) → kembali ke halaman masuk
    const { data: sub } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    });

    return () => {
      alive = false;
      window.removeEventListener("mymoney:changed", onChange);
      sub.subscription.unsubscribe();
    };
  }, [router]);

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }
  return <AppShell user={user}>{children}</AppShell>;
}
