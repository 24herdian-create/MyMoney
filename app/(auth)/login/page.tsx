"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthHeader, Divider, GoogleButton, RedirectIfAuthed, translateAuthError } from "@/components/AuthBits";
import { ErrorBox, Field } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("error")) setError("Proses masuk gagal. Silakan coba lagi.");
    if (p.get("confirmed")) setInfo("Email berhasil dikonfirmasi. Silakan masuk.");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) {
      setError(translateAuthError(error.message));
      setLoading(false);
      return;
    }
    router.replace("/beranda");
  }

  return (
    <>
      <RedirectIfAuthed />
      <AuthHeader title="Selamat datang kembali 👋" subtitle="Masuk untuk melanjutkan ke MyMoney" />
      <GoogleButton />
      <Divider />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <input type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
        </Field>
        <Field label="Kata sandi">
          <input type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <div className="text-right">
          <Link href="/lupa-password" className="text-xs font-semibold text-brand-600 hover:underline">Lupa kata sandi?</Link>
        </div>
        {info && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{info}</div>}
        {error && <ErrorBox message={error} />}
        <button className="btn-primary w-full py-3" disabled={loading}>{loading ? "Memproses..." : "Masuk"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Belum punya akun? <Link href="/register" className="font-semibold text-brand-600 hover:underline">Daftar gratis</Link>
      </p>
    </>
  );
}
