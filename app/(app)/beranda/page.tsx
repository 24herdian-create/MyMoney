"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ChevronRight, Eye, EyeOff, SlidersHorizontal, TrendingDown, TrendingUp } from "lucide-react";
import { debtPaid, getAccounts, getDebts, getGoals, getProfile, getTransactions, updateProfile } from "@/lib/api";
import { loadBudgetProgress } from "@/lib/budget";
import { notifyChange, useData } from "@/lib/hooks";
import { GRANULARITY_LABEL, byCategory, rangeSeries, sumFlow, wealth } from "@/lib/stats";
import { getRange, loadSavedRange, makeRange, rangeTitle, saveRange, type DateRange } from "@/lib/periods";
import { clsx, formatDate, formatRp, monthLabel, today } from "@/lib/format";
import { ACCOUNT_TYPES, DEFAULT_WIDGETS, WIDGETS, type DashboardWidgets, type WidgetKey } from "@/lib/types";
import { EmptyState, ErrorBox, IconBadge, LoadingBlock, Modal, Money, Progress } from "@/components/ui";
import { CategoryDonut, IncomeExpenseChart } from "@/components/Charts";
import { TxRow } from "@/components/TransactionList";
import { DateRangePicker } from "@/components/DateRangePicker";
import { useTxForm } from "@/components/TransactionForm";

export default function BerandaPage() {
  const [hideAmounts, setHideAmounts] = useState(false);
  const [customize, setCustomize] = useState(false);
  const { open } = useTxForm();

  const { data, loading, error } = useData(async () => {
    const month = getRange("month");
    const [profile, accounts, debts, goals, txs, recent, budgets] = await Promise.all([
      getProfile(),
      getAccounts(),
      getDebts(),
      getGoals(),
      // Hanya bulan berjalan, untuk kartu Pemasukan/Pengeluaran di atas. Grafik punya data sendiri.
      getTransactions({ start: month.start, end: month.end, excludeDebt: true }),
      getTransactions({ limit: 10 }),
      loadBudgetProgress(),
    ]);
    return { profile, accounts, debts, goals, txs, recent, budgets };
  });

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const { profile, accounts, debts, goals, txs, recent, budgets } = data;
  const widgets: DashboardWidgets = profile?.dashboard_widgets ?? DEFAULT_WIDGETS;
  const visible = widgets.order.filter((k) => !widgets.hidden.includes(k));

  const month = getRange("month");
  const flow = sumFlow(txs);
  const w = wealth(accounts, debts);
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
  })();
  const M = (v: number, cls?: string) =>
    hideAmounts ? <span className={cls}>Rp•••••</span> : <Money value={v} className={cls} />;

  const sections: Record<WidgetKey, React.ReactNode> = {
    /* ---------- a) Total aset ---------- */
    net_worth: (
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-900 to-brand-700 p-5 text-white shadow-lg shadow-brand-600/20 sm:p-7">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-20 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-sm text-emerald-50/90">Total Aset</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{M(w.totalAssets)}</p>
            <p className="mt-1 text-xs text-emerald-50/80">
              Kekayaan bersih {hideAmounts ? "Rp•••••" : formatRp(w.netWorth)} · {accounts.filter((a) => a.include_in_total).length} sumber dana
            </p>
          </div>
          <button onClick={() => setHideAmounts((v) => !v)} className="rounded-full bg-white/15 p-2 hover:bg-white/25" aria-label="Sembunyikan nominal">
            {hideAmounts ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
            <p className="flex items-center gap-1 text-xs text-emerald-50/90"><TrendingUp size={14} /> Pemasukan {monthLabel(new Date(), false)}</p>
            <p className="mt-1 font-bold">{M(flow.income)}</p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
            <p className="flex items-center gap-1 text-xs text-emerald-50/90"><TrendingDown size={14} /> Pengeluaran {monthLabel(new Date(), false)}</p>
            <p className="mt-1 font-bold">{M(flow.expense)}</p>
          </div>
        </div>
      </div>
    ),

    /* ---------- b) Saldo per sumber dana ---------- */
    accounts: (
      <Section title="Saldo per Sumber Dana" href="/aset">
        {accounts.length === 0 ? (
          <EmptyState icon="🏦" title="Belum ada akun" />
        ) : (
          <div className="scroll-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
            {accounts.map((a) => {
              const t = ACCOUNT_TYPES.find((x) => x.value === a.type);
              return (
                <Link key={a.id} href={`/aset?akun=${a.id}`} className="min-w-[170px] flex-1 rounded-2xl border border-slate-200 p-3.5 transition hover:border-brand-500 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <IconBadge icon={t?.icon ?? "💳"} color={a.color} size={32} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{a.name}</p>
                      <p className="truncate text-[11px] text-slate-500">{t?.label}</p>
                    </div>
                  </div>
                  <p className={clsx("mt-3 font-bold", a.balance < 0 && "text-expense")}>{M(a.balance)}</p>
                </Link>
              );
            })}
          </div>
        )}
      </Section>
    ),

    /* ---------- c) Anggaran ---------- */
    budgets: (
      <Section title="Anggaran" href="/anggaran">
        {budgets.length === 0 ? (
          <EmptyState icon="🎯" title="Belum ada anggaran" action={<Link href="/anggaran" className="btn-outline">Buat anggaran</Link>} />
        ) : (
          <div className="space-y-4">
            {budgets.slice(0, 5).map((b) => (
              <div key={b.budget.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 font-semibold">
                    <span>{b.budget.category?.icon}</span> {b.budget.category?.name}
                  </span>
                  <span className={clsx("text-xs font-bold", b.pct >= 100 ? "text-expense" : b.pct >= 80 ? "text-amber-600" : "text-slate-500")}>
                    {Math.round(b.pct)}%
                  </span>
                </div>
                <Progress value={b.pct} />
                <p className="mt-1 text-xs text-slate-500">
                  {hideAmounts ? "•••" : `${formatRp(b.spent)} dari ${formatRp(b.budget.amount)}`}
                </p>
              </div>
            ))}
          </div>
        )}
      </Section>
    ),

    /* ---------- d) Grafik ---------- */
    chart: (
      <Section title="Pemasukan & Pengeluaran" href="/laporan" linkLabel="Laporan">
        <FlowChart hideAmounts={hideAmounts} />
      </Section>
    ),

    /* ---------- Target tabungan ---------- */
    goals: (
      <Section title="Target Tabungan" href="/target">
        {goals.length === 0 ? (
          <EmptyState icon="🐷" title="Belum ada target" action={<Link href="/target" className="btn-outline">Buat target</Link>} />
        ) : (
          <div className="space-y-4">
            {goals.slice(0, 4).map((g) => {
              const saved = g.account_id ? accounts.find((a) => a.id === g.account_id)?.balance ?? 0 : g.saved_amount;
              const pct = (saved / g.target_amount) * 100;
              return (
                <div key={g.id}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-semibold">{g.icon} {g.name}</span>
                    <span className="text-xs font-bold text-brand-600">{Math.min(100, Math.round(pct))}%</span>
                  </div>
                  <Progress value={pct} color="#059669" />
                  <p className="mt-1 text-xs text-slate-500">{hideAmounts ? "•••" : `${formatRp(saved)} / ${formatRp(g.target_amount)}`}</p>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    ),

    /* ---------- Hutang & piutang ---------- */
    debts: (
      <Section title="Hutang & Piutang" href="/hutang">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-rose-50 p-3 dark:bg-rose-500/10">
            <p className="text-xs text-rose-700 dark:text-rose-300">Sisa hutang</p>
            <p className="mt-1 font-bold text-rose-700 dark:text-rose-300">{M(w.payable)}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
            <p className="text-xs text-emerald-700 dark:text-emerald-300">Sisa piutang</p>
            <p className="mt-1 font-bold text-emerald-700 dark:text-emerald-300">{M(w.receivable)}</p>
          </div>
        </div>
        {(() => {
          const upcoming = debts
            .filter((d) => d.due_date && d.amount - debtPaid(d) > 0)
            .sort((a, b) => a.due_date!.localeCompare(b.due_date!))
            .slice(0, 3);
          if (!upcoming.length) return <p className="mt-3 text-xs text-slate-500">Tidak ada jatuh tempo mendatang.</p>;
          return (
            <div className="mt-3 space-y-2">
              {upcoming.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-sm">
                  <span className="truncate">{d.kind === "payable" ? "↗︎ ke" : "↙︎ dari"} {d.person}</span>
                  <span className={clsx("text-xs font-semibold", d.due_date! < today() ? "text-expense" : "text-slate-500")}>
                    {formatDate(d.due_date!)}
                  </span>
                </div>
              ))}
            </div>
          );
        })()}
      </Section>
    ),

    /* ---------- e) 10 transaksi terakhir ---------- */
    recent: (
      <Section title="10 Transaksi Terakhir" href="/transaksi">
        {recent.length === 0 ? (
          <EmptyState icon="📝" title="Belum ada transaksi" desc="Mulai catat pemasukan & pengeluaran Anda." action={<button className="btn-primary" onClick={() => open()}>Tambah transaksi</button>} />
        ) : (
          <div className="-mx-2 divide-y divide-slate-100 dark:divide-slate-800/70">
            {recent.map((t) => (
              <div key={t.id} className="flex items-center">
                <div className="flex-1"><TxRow t={t} /></div>
                <span className="hidden w-24 shrink-0 pr-2 text-right text-xs text-slate-400 sm:block">{formatDate(t.date)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>
    ),
  };

  const FULL: WidgetKey[] = ["net_worth", "accounts", "chart", "recent"];

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{greeting},</p>
          <h1 className="text-2xl font-extrabold tracking-tight">{profile?.full_name?.split(" ")[0] ?? "Kamu"} 👋</h1>
        </div>
        <button className="btn-outline" onClick={() => setCustomize(true)}>
          <SlidersHorizontal size={16} /> <span className="hidden sm:inline">Atur Beranda</span>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {visible.map((k) => (
          <div key={k} className={clsx(FULL.includes(k) && "lg:col-span-2")}>{sections[k]}</div>
        ))}
      </div>
      {visible.length === 0 && (
        <EmptyState icon="🙈" title="Semua widget disembunyikan" action={<button className="btn-outline" onClick={() => setCustomize(true)}>Atur Beranda</button>} />
      )}

      {customize && <CustomizeModal initial={widgets} onClose={() => setCustomize(false)} />}
    </>
  );
}

function Section({ title, href, linkLabel = "Lihat semua", children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="card h-full">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold">{title}</h2>
        {href && (
          <Link href={href} className="flex items-center text-xs font-semibold text-brand-600 hover:underline">
            {linkLabel} <ChevronRight size={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Pengaturan widget beranda: tampil/sembunyi + urutan */
function CustomizeModal({ initial, onClose }: { initial: DashboardWidgets; onClose: () => void }) {
  // Pastikan widget baru (jika ada) ikut muncul di daftar
  const allKeys = [...initial.order, ...WIDGETS.map((w) => w.key).filter((k) => !initial.order.includes(k))];
  const [order, setOrder] = useState<WidgetKey[]>(allKeys);
  const [hidden, setHidden] = useState<WidgetKey[]>(initial.hidden);
  const [saving, setSaving] = useState(false);

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  };
  const toggle = (k: WidgetKey) => setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));

  async function save() {
    setSaving(true);
    try {
      await updateProfile({ dashboard_widgets: { order, hidden } });
      notifyChange();
      onClose();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Atur Beranda"
      footer={
        <>
          <button className="btn-ghost" onClick={() => { setOrder(DEFAULT_WIDGETS.order); setHidden([]); }}>Reset</button>
          <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
          <button className="btn-primary flex-1" onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button>
        </>
      }
    >
      <p className="mb-3 text-sm text-slate-500">Pilih widget yang ingin ditampilkan & atur urutannya.</p>
      <div className="space-y-2">
        {order.map((k, i) => {
          const w = WIDGETS.find((x) => x.key === k)!;
          const on = !hidden.includes(k);
          return (
            <div key={k} className={clsx("flex items-center gap-3 rounded-xl border p-3", on ? "border-slate-200 dark:border-slate-700" : "border-dashed border-slate-200 opacity-60 dark:border-slate-700")}>
              <input type="checkbox" checked={on} onChange={() => toggle(k)} className="h-5 w-5 accent-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{w.label}</p>
                <p className="truncate text-xs text-slate-500">{w.desc}</p>
              </div>
              <div className="flex flex-col">
                <button className="rounded p-0.5 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Naik"><ChevronUp size={16} /></button>
                <button className="rounded p-0.5 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label="Turun"><ChevronDown size={16} /></button>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/**
 * Grafik pemasukan & pengeluaran dengan rentang waktu yang bisa dipilih (v2.1).
 * Pilihan rentang diingat di browser. Satuan grafik menyesuaikan:
 * harian (≤ 62 hari), bulanan (≤ 24 bulan), tahunan (lebih dari itu).
 */
function FlowChart({ hideAmounts }: { hideAmounts: boolean }) {
  const [range, setRange] = useState<DateRange>(() => makeRange("6m"));
  useEffect(() => setRange(loadSavedRange("beranda", makeRange("6m"))), []);
  const change = (r: DateRange) => { setRange(r); saveRange("beranda", r); };

  const { data: txs, loading } = useData(
    () => getTransactions({ start: range.start, end: range.end, excludeDebt: true }),
    [range.start, range.end]
  );

  const list = txs ?? [];
  const series = rangeSeries(list, range.start, range.end);
  const flow = sumFlow(list);
  const cats = byCategory(list, "expense");

  return (
    <div className="space-y-5">
      <DateRangePicker value={range} onChange={change} />

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 px-2 py-2.5 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500">Pemasukan</p>
          <p className="truncate text-sm font-bold tabular-nums text-income">{hideAmounts ? "•••" : formatRp(flow.income)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2.5 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500">Pengeluaran</p>
          <p className="truncate text-sm font-bold tabular-nums text-expense">{hideAmounts ? "•••" : formatRp(flow.expense)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2.5 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500">Selisih</p>
          <p className={clsx("truncate text-sm font-bold tabular-nums", flow.net >= 0 ? "text-income" : "text-expense")}>
            {hideAmounts ? "•••" : formatRp(flow.net)}
          </p>
        </div>
      </div>

      {loading && !txs ? <LoadingBlock /> : (
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-semibold text-slate-500">
              {rangeTitle(range)} · {GRANULARITY_LABEL[series.granularity]}
            </p>
            <IncomeExpenseChart data={series.data} />
          </div>
          <div className="min-w-0">
            <p className="mb-2 text-xs font-semibold text-slate-500">Pengeluaran per kategori</p>
            {!cats.length ? (
              <EmptyState icon="🧾" title="Belum ada pengeluaran di rentang ini" />
            ) : (
              <>
                <CategoryDonut data={cats} height={170} />
                <div className="mt-2 space-y-1.5">
                  {cats.slice(0, 5).map((c) => (
                    <div key={c.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                      <span className="flex-1 truncate">{c.icon} {c.name}</span>
                      <span className="font-semibold tabular-nums">{hideAmounts ? "•••" : formatRp(c.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
