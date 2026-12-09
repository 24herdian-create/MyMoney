"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorBox, Field, Spinner } from "@/components/ui";

// Dibuka setelah klik tautan reset (sesi sementara sudah aktif lewat /auth/callback)
export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState<"loading" | "ok" | "none">("loading");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient().auth.getSession().then(({ data }) => setReady(data.session ? "ok" : "none"));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) return setError("Kata sandi minimal 6 karakter.");
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message);
    router.replace("/beranda");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      {ready === "loading" ? (
        <Spinner />
      ) : ready === "none" ? (
        <div className="card w-full max-w-sm space-y-3 text-center">
          <h1 className="text-xl font-extrabold">Tautan tidak berlaku</h1>
          <p className="text-sm text-slate-500">
            Tautan reset sudah kedaluwarsa atau dibuka di browser lain. Minta tautan baru dan buka di browser yang sama.
          </p>
          <Link href="/lupa-password" className="btn-primary w-full">Minta tautan baru</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
          <h1 className="text-xl font-extrabold">Buat kata sandi baru</h1>
          <Field label="Kata sandi baru">
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          </Field>
          {error && <ErrorBox message={error} />}
          <button className="btn-primary w-full" disabled={loading}>{loading ? "Menyimpan..." : "Simpan"}</button>
        </form>
      )}
    </div>
  );
}
