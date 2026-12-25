"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, LogOut, Moon, Smartphone, Sun } from "lucide-react";
import { downloadFile, getProfile, getTransactions, transactionsToCsv, updateProfile } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import { createClient } from "@/lib/supabase/client";
import { today } from "@/lib/format";
import { APP_VERSION } from "@/lib/version";
import { ErrorBox, Field, LoadingBlock, PageHeader } from "@/components/ui";
import { logout, useTheme } from "@/components/AppShell";

export default function PengaturanPage() {
  const router = useRouter();
  const { dark, toggle } = useTheme();
  const { data: profile, loading } = useData(getProfile);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [provider, setProvider] = useState("email");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { if (profile) setName(profile.full_name ?? ""); }, [profile]);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? "");
      setProvider(data.user?.app_metadata?.provider ?? "email");
    });
  }, []);

  const flash = (m: string) => { setMsg(m); setErr(null); setTimeout(() => setMsg(null), 3000); };

  async function saveName() {
    try {
      await updateProfile({ full_name: name.trim() });
      notifyChange();
      flash("Profil disimpan.");
    } catch (e) { setErr(e instanceof Error ? e.message : "Gagal"); }
  }
  async function changePassword() {
    if (pw.length < 6) return setErr("Kata sandi minimal 6 karakter.");
    const { error } = await createClient().auth.updateUser({ password: pw });
    if (error) setErr(error.message);
    else { setPw(""); flash("Kata sandi diperbarui."); }
  }
  async function exportAll() {
    const txs = await getTransactions({ limit: 100000 });
    downloadFile(`mymoney-semua-transaksi-${today()}.csv`, transactionsToCsv(txs));
  }

  if (loading && !profile) return <LoadingBlock />;

  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Profil, tampilan & data" />
      <div className="grid max-w-3xl grid-cols-1 gap-4">
        {msg && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{msg}</div>}
        {err && <ErrorBox message={err} />}

        <section className="card space-y-4">
          <h2 className="font-bold">Profil</h2>
          <Field label="Email"><input className="input opacity-70" value={email} disabled /></Field>
          <div className="flex items-end gap-2">
            <Field label="Nama"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <button className="btn-primary" onClick={saveName}>Simpan</button>
          </div>
          <p className="text-xs text-slate-500">Masuk dengan: <b>{provider === "google" ? "Google" : "Email & kata sandi"}</b></p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Keamanan</h2>
          <div className="flex items-end gap-2">
            <Field label={provider === "google" ? "Buat kata sandi (agar bisa masuk tanpa Google)" : "Kata sandi baru"}>
              <input type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="min. 6 karakter" />
            </Field>
            <button className="btn-outline" onClick={changePassword}>Ubah</button>
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Tampilan</h2>
          <button className="btn-outline" onClick={toggle}>{dark ? <Sun size={16} /> : <Moon size={16} />} Mode {dark ? "terang" : "gelap"}</button>
          <div className="flex gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
            <Smartphone className="shrink-0 text-brand-600" size={20} />
            <p>
              <b>Pasang di HP:</b> buka MyMoney di Chrome (Android) → menu ⋮ → <i>Tambahkan ke layar utama / Instal aplikasi</i>.
              Di iPhone (Safari) → tombol Bagikan → <i>Tambah ke Layar Utama</i>.
            </p>
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-bold">Data</h2>
          <p className="text-sm text-slate-500">Unduh semua transaksi sebagai CSV (bisa dibuka di Excel / Google Sheets).</p>
          <button className="btn-outline" onClick={exportAll}><Download size={16} /> Ekspor semua transaksi</button>
        </section>

        <button className="btn-danger" onClick={() => logout(router)}><LogOut size={16} /> Keluar</button>
        <p className="text-center text-xs text-slate-400">MyMoney versi {APP_VERSION}</p>
      </div>
    </>
  );
}
