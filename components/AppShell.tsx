"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Home, ArrowLeftRight, Wallet, PieChart, HandCoins, Target, BarChart3, Tags, Settings,
  Plus, LayoutGrid, LogOut, Moon, Sun,
} from "lucide-react";
import { TxFormProvider, useTxForm } from "./TransactionForm";
import { Modal } from "./ui";
import { createClient } from "@/lib/supabase/client";
import { asset } from "@/lib/base";
import { clsx } from "@/lib/format";

const NAV = [
  { href: "/beranda", label: "Beranda", icon: Home },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/aset", label: "Aset", icon: Wallet },
  { href: "/anggaran", label: "Anggaran", icon: PieChart },
  { href: "/hutang", label: "Hutang", icon: HandCoins },
  { href: "/target", label: "Target", icon: Target },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/kategori", label: "Kategori", icon: Tags },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];
const BOTTOM = ["/beranda", "/transaksi", "/anggaran"];

export interface ShellUser {
  name: string;
  email: string;
  avatar: string | null;
}

export function AppShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  return (
    <TxFormProvider>
      <Shell user={user}>{children}</Shell>
    </TxFormProvider>
  );
}

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
  };
  return { dark, toggle };
}

export async function logout(router: ReturnType<typeof useRouter>) {
  await createClient().auth.signOut();
  router.replace("/login");
}

function Avatar({ user, size = 36 }: { user: ShellUser; size?: number }) {
  if (user.avatar)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatar} alt="" width={size} height={size} className="rounded-full" referrerPolicy="no-referrer" />;
  return (
    <span className="inline-flex items-center justify-center rounded-full bg-brand-600 font-bold text-white" style={{ width: size, height: size }}>
      {user.name.charAt(0).toUpperCase()}
    </span>
  );
}

function Logo() {
  return (
    <Link href="/beranda" className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/icon.svg")} alt="" width={34} height={34} />
      <span className="text-lg font-extrabold tracking-tight">MyMoney</span>
    </Link>
  );
}

function Shell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { open } = useTxForm();
  const { dark, toggle } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <div className="min-h-dvh lg:flex">
      {/* ---------- Sidebar (PC / tablet besar) ---------- */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="px-2"><Logo /></div>
        <button className="btn-primary mt-6 w-full" onClick={() => open()}>
          <Plus size={18} /> Tambah Transaksi
        </button>
        <nav className="scroll-thin mt-5 flex-1 space-y-0.5 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                active(href)
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-100"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              )}
            >
              <Icon size={19} /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center gap-3 px-2">
            <Avatar user={user} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="mt-2 flex gap-1">
            <button className="btn-ghost flex-1 px-2" onClick={toggle} aria-label="Ganti tema">
              {dark ? <Sun size={16} /> : <Moon size={16} />} {dark ? "Terang" : "Gelap"}
            </button>
            <button className="btn-ghost flex-1 px-2" onClick={() => logout(router)}>
              <LogOut size={16} /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- Header (HP) ---------- */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/70 bg-slate-50/85 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <button className="rounded-full p-2 hover:bg-slate-200/60 dark:hover:bg-slate-800" onClick={toggle} aria-label="Ganti tema">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link href="/pengaturan"><Avatar user={user} size={32} /></Link>
        </div>
      </header>

      {/* ---------- Konten ---------- */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
        {children}
      </main>

      {/* ---------- Navigasi bawah (HP) ---------- */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5">
          {BOTTOM.slice(0, 2).map((h) => <BottomItem key={h} href={h} active={active(h)} />)}
          <div className="flex justify-center">
            <button
              onClick={() => open()}
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-lg shadow-brand-700/30 active:scale-95"
              aria-label="Tambah transaksi"
            >
              <Plus size={26} />
            </button>
          </div>
          <BottomItem href={BOTTOM[2]} active={active(BOTTOM[2])} />
          <button
            onClick={() => setMoreOpen(true)}
            className={clsx(
              "flex flex-col items-center gap-0.5 py-1 text-[10px] font-semibold",
              NAV.some((n) => !BOTTOM.includes(n.href) && active(n.href)) ? "text-brand-600" : "text-slate-500"
            )}
          >
            <LayoutGrid size={21} /> Lainnya
          </button>
        </div>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Menu">
        <div className="grid grid-cols-3 gap-2">
          {NAV.filter((n) => !BOTTOM.includes(n.href)).map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMoreOpen(false)}
              className={clsx(
                "flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-semibold",
                active(href) ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-100" : "border-slate-200 dark:border-slate-700"
              )}
            >
              <Icon size={22} /> {label}
            </Link>
          ))}
          <button onClick={() => logout(router)} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-4 text-xs font-semibold text-rose-600 dark:border-slate-700">
            <LogOut size={22} /> Keluar
          </button>
        </div>
      </Modal>
    </div>
  );
}

function BottomItem({ href, active }: { href: string; active: boolean }) {
  const item = NAV.find((n) => n.href === href)!;
  const Icon = item.icon;
  return (
    <Link href={href} className={clsx("flex flex-col items-center gap-0.5 py-1 text-[10px] font-semibold", active ? "text-brand-600" : "text-slate-500")}>
      <Icon size={21} /> {item.label}
    </Link>
  );
}
