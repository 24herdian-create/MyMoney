"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { siteUrl } from "@/lib/base";
import { AuthHeader, Divider, GoogleButton, RedirectIfAuthed, translateAuthError } from "@/components/AuthBits";
import { ErrorBox, Field } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) return setError("Kata sandi minimal 6 karakter.");
    if (password !== password2) return setError("Konfirmasi kata sandi tidak sama.");
    setLoading(true);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: siteUrl("/auth/callback/"),
      },
    });
    setLoading(false);
    if (error) return setError(translateAuthError(error.message));
    // Jika konfirmasi email dimatikan di Supabase, sesi langsung aktif
    if (data.session) {
      router.replace("/beranda");
    } else {
      setSent(true);
    }
  }

  if (sent)
    return (
      <div className="text-center">
        <div className="text-5xl">📬</div>
        <h1 className="mt-4 text-2xl font-extrabold">Cek email Anda</h1>
        <p className="mt-2 text-sm text-slate-500">
          Kami mengirim tautan konfirmasi ke <b>{email}</b>. Klik tautan tersebut untuk mengaktifkan akun.
        </p>
        <Link href="/login" className="btn-outline mt-6 w-full">Kembali ke halaman masuk</Link>
      </div>
    );

  return (
    <>
      <RedirectIfAuthed />
      <AuthHeader title="Buat akun MyMoney" subtitle="Gratis, cukup 1 menit" />
      <GoogleButton label="Daftar dengan Google" />
      <Divider />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama lengkap">
          <input required className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama Anda" />
        </Field>
        <Field label="Email">
          <input type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kata sandi">
            <input type="password" required autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="min. 6 karakter" />
          </Field>
          <Field label="Ulangi">
            <input type="password" required autoComplete="new-password" className="input" value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder="••••••" />
          </Field>
        </div>
        {error && <ErrorBox message={error} />}
        <button className="btn-primary w-full py-3" disabled={loading}>{loading ? "Mendaftarkan..." : "Daftar"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Sudah punya akun? <Link href="/login" className="font-semibold text-brand-600 hover:underline">Masuk</Link>
      </p>
    </>
  );
}
