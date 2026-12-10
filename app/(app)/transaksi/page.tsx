"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { downloadFile, getAccounts, getCategories, getTransactions, transactionsToCsv } from "@/lib/api";
import { useData, useDebounced } from "@/lib/hooks";
import { getRange, loadSavedRange, makeRange, rangeLabel, saveRange, type DateRange, type ViewMode } from "@/lib/periods";
import { sumFlow } from "@/lib/stats";
import { clsx, formatRp } from "@/lib/format";
import type { TxType } from "@/lib/types";
import { EmptyState, ErrorBox, LoadingBlock, PageHeader, Segmented } from "@/components/ui";
import { TransactionList } from "@/components/TransactionList";
import { useTxForm } from "@/components/TransactionForm";
import { DateRangePicker } from "@/components/DateRangePicker";

export default function TransaksiPage() {
  const { open } = useTxForm();
  const [mode, setMode] = useState<ViewMode | "custom">("month");
  const [custom, setCustom] = useState<DateRange>(() => makeRange("30d"));
  useEffect(() => setCustom(loadSavedRange("transaksi", makeRange("30d"))), []);
  const changeCustom = (r: DateRange) => { setCustom(r); saveRange("transaksi", r); };
  const [offset, setOffset] = useState(0);
  const [type, setType] = useState<TxType | "">("");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");

  const range = mode === "custom"
    ? { start: custom.start, end: custom.end, label: rangeLabel(custom.start, custom.end) }
    : getRange(mode, offset);

  const meta = useData(async () => {
    const [accounts, categories] = await Promise.all([getAccounts(true), getCategories()]);
    return { accounts, categories };
  });

  const q = useDebounced(search);
  const { data: txs, loading, error } = useData(
    () => getTransactions({ start: range.start, end: range.end, type, accountId, categoryId, search: q }),
    [range.start, range.end, type, accountId, categoryId, q]
  );

  const flow = sumFlow(txs ?? []);
  const transferTotal = (txs ?? []).filter((t) => t.type === "transfer").reduce((s, t) => s + t.amount, 0);

  return (
    <>
      <PageHeader
        title="Transaksi"
        subtitle="Pemasukan, pengeluaran & transfer antar akun"
        action={
          <div className="flex gap-2">
            <button
              className="btn-outline"
              disabled={!txs?.length}
              onClick={() => downloadFile(`mymoney-transaksi-${range.start}_${range.end}.csv`, transactionsToCsv(txs ?? []))}
            >
              <Download size={16} /> <span className="hidden sm:inline">Ekspor CSV</span>
            </button>
            <button className="btn-primary hidden lg:inline-flex" onClick={() => open()}>
              <Plus size={16} /> Tambah
            </button>
          </div>
        }
      />

      {/* Periode */}
      <div className="card mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            value={mode}
            onChange={(v) => { setMode(v); setOffset(0); }}
            options={[
              { value: "day", label: "Harian" },
              { value: "week", label: "Mingguan" },
              { value: "month", label: "Bulanan" },
              { value: "year", label: "Tahunan" },
              { value: "custom", label: "Kustom" },
            ]}
          />
          {mode !== "custom" && (
          <div className="flex items-center gap-1">
            <button className="btn-ghost px-2" onClick={() => setOffset((o) => o - 1)} aria-label="Sebelumnya"><ChevronLeft size={18} /></button>
            <button className="min-w-[150px] text-center text-sm font-bold" onClick={() => setOffset(0)} title="Kembali ke periode ini">
              {range.label}
            </button>
            <button className="btn-ghost px-2" onClick={() => setOffset((o) => o + 1)} aria-label="Berikutnya"><ChevronRight size={18} /></button>
          </div>
          )}
        </div>

        {mode === "custom" && <DateRangePicker value={custom} onChange={changeCustom} />}

        {/* Ringkasan */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Pemasukan" value={flow.income} cls="text-income" />
          <Stat label="Pengeluaran" value={flow.expense} cls="text-expense" />
          <Stat label="Selisih" value={flow.net} cls={flow.net >= 0 ? "text-income" : "text-expense"} />
        </div>
        {transferTotal > 0 && (
          <p className="text-center text-xs text-slate-500">Transfer antar akun: <span className="font-semibold text-transfer">{formatRp(transferTotal)}</span></p>
        )}
      </div>

      {/* Filter */}
      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div className="relative col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input className="input pl-9" placeholder="Cari catatan..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={type} onChange={(e) => setType(e.target.value as TxType | "")}>
          <option value="">Semua jenis</option>
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
          <option value="transfer">Transfer</option>
        </select>
        <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">Semua akun</option>
          {meta.data?.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="input col-span-2 lg:col-span-1" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Semua kategori</option>
          {meta.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
      </div>

      <div className="card">
        {error ? <ErrorBox message={error} /> : loading && !txs ? <LoadingBlock /> : !txs?.length ? (
          <EmptyState icon="🧾" title="Tidak ada transaksi" desc="Belum ada transaksi pada periode / filter ini." action={<button className="btn-primary" onClick={() => open()}><Plus size={16} /> Tambah transaksi</button>} />
        ) : (
          <>
            <p className="mb-3 px-2 text-xs text-slate-500">{txs.length} transaksi</p>
            <TransactionList items={txs} contextAccountId={accountId || undefined} />
          </>
        )}
      </div>
    </>
  );
}

function Stat({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2.5 dark:bg-slate-800/60">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={clsx("mt-0.5 truncate text-sm font-bold tabular-nums sm:text-base", cls)}>{formatRp(value)}</p>
    </div>
  );
}
