"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { siteUrl } from "@/lib/base";
import { AuthHeader, translateAuthError } from "@/components/AuthBits";
import { ErrorBox, Field } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: siteUrl("/auth/callback/?next=/reset-password/"),
    });
    setLoading(false);
    if (error) setError(translateAuthError(error.message));
    else setSent(true);
  }

  return (
    <>
      <AuthHeader title="Lupa kata sandi" subtitle="Kami kirim tautan untuk membuat kata sandi baru" />
      {sent ? (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          Jika <b>{email}</b> terdaftar, tautan reset sudah dikirim. Buka email di perangkat & browser yang sama.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email">
            <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
          </Field>
          {error && <ErrorBox message={error} />}
          <button className="btn-primary w-full py-3" disabled={loading}>{loading ? "Mengirim..." : "Kirim tautan reset"}</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">← Kembali ke halaman masuk</Link>
      </p>
    </>
  );
}
