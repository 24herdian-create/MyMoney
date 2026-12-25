"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { deleteBudget, getCategories, saveBudget } from "@/lib/api";
import { loadBudgetProgress, type BudgetProgress } from "@/lib/budget";
import { notifyChange, useData } from "@/lib/hooks";
import { PERIOD_LABEL, getRange, loadSavedRange, makeRange, saveRange, type DateRange } from "@/lib/periods";
import { clsx, formatRp, today } from "@/lib/format";
import type { Budget, BudgetPeriod } from "@/lib/types";
import {
  EmptyState, ErrorBox, Field, IconBadge, LoadingBlock, Modal, MoneyInput, PageHeader, Progress, Segmented, confirmDelete,
} from "@/components/ui";
import { DateRangePicker } from "@/components/DateRangePicker";

export default function AnggaranPage() {
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Partial<Budget> | null>(null);
  // v2.1: "period" = ikuti periode tiap anggaran, "custom" = hitung pada rentang tanggal pilihan
  const [view, setView] = useState<"period" | "custom">("period");
  const [custom, setCustom] = useState<DateRange>(() => makeRange("this_month"));
  useEffect(() => setCustom(loadSavedRange("anggaran", makeRange("this_month"))), []);
  const changeCustom = (r: DateRange) => { setCustom(r); saveRange("anggaran", r); };

  const override = view === "custom" ? { start: custom.start, end: custom.end } : undefined;
  const { data, loading, error } = useData(
    () => loadBudgetProgress(offset, override),
    [offset, view, custom.start, custom.end]
  );

  const list = data ?? [];
  const totalBudget = list.reduce((s, b) => s + b.budget.amount, 0);
  const totalSpent = list.reduce((s, b) => s + b.spent, 0);
  const over = list.filter((b) => b.pct >= 100);
  const month = getRange("month", offset);

  return (
    <>
      <PageHeader
        title="Anggaran"
        subtitle="Batas pengeluaran per kategori & progresnya"
        action={<button className="btn-primary" onClick={() => setEditing({ period: "monthly" })}><Plus size={16} /> Buat Anggaran</button>}
      />

      <div className="card mb-4">
        <Segmented
          className="mb-4"
          value={view}
          onChange={setView}
          options={[{ value: "period", label: "Periode anggaran" }, { value: "custom", label: "Rentang tanggal" }]}
        />
        <div className="flex flex-wrap items-end justify-between gap-3">
          {view === "period" ? (
            <div>
              <p className="card-title">Periode berjalan</p>
              <div className="mt-1 flex items-center gap-1">
                <button className="btn-ghost px-2 py-1" onClick={() => setOffset((o) => o - 1)} aria-label="Sebelumnya"><ChevronLeft size={18} /></button>
                <button className="text-base font-bold" onClick={() => setOffset(0)}>{offset === 0 ? "Saat ini" : `${offset > 0 ? "+" : ""}${offset} periode`} · {month.label}</button>
                <button className="btn-ghost px-2 py-1" onClick={() => setOffset((o) => o + 1)} aria-label="Berikutnya"><ChevronRight size={18} /></button>
              </div>
              <p className="text-xs text-slate-400">Geser periode berlaku untuk anggaran mingguan, bulanan & tahunan.</p>
            </div>
          ) : (
            <div className="w-full min-w-0 sm:w-auto sm:flex-1">
              <DateRangePicker value={custom} onChange={changeCustom} />
              <p className="mt-2 text-xs text-slate-400">Pengeluaran setiap kategori dihitung pada rentang ini dan dibandingkan dengan batas anggarannya.</p>
            </div>
          )}
          <div className="sm:text-right">
            <p className="text-xs text-slate-500">Terpakai</p>
            <p className="text-xl font-extrabold tabular-nums">{formatRp(totalSpent)}</p>
            <p className="text-xs text-slate-500">dari {formatRp(totalBudget)}</p>
          </div>
        </div>
        <div className="mt-4"><Progress value={totalBudget ? (totalSpent / totalBudget) * 100 : 0} /></div>
        {over.length > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertTriangle size={14} /> {over.length} anggaran melebihi batas: {over.map((b) => b.budget.category?.name).join(", ")}
          </p>
        )}
      </div>

      {error ? <ErrorBox message={error} /> : loading && !data ? <LoadingBlock /> : list.length === 0 ? (
        <div className="card">
          <EmptyState icon="🎯" title="Belum ada anggaran" desc="Tentukan batas pengeluaran, mis. Makan Rp2.000.000/bulan." action={<button className="btn-primary" onClick={() => setEditing({ period: "monthly" })}>Buat anggaran</button>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((b) => <BudgetCard key={b.budget.id} p={b} onClick={() => setEditing(b.budget)} />)}
        </div>
      )}

      {editing && <BudgetForm initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function BudgetCard({ p, onClick }: { p: BudgetProgress; onClick: () => void }) {
  const c = p.budget.category;
  const status = p.pct >= 100 ? "Melebihi batas" : p.pct >= 80 ? "Hampir habis" : "Aman";
  const statusCls = p.pct >= 100 ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
    : p.pct >= 80 ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300";
  return (
    <button onClick={onClick} className="card text-left transition hover:border-brand-500">
      <div className="flex items-start gap-3">
        <IconBadge icon={c?.icon ?? "📦"} color={c?.color ?? "#64748b"} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{c?.name ?? "Kategori dihapus"}</p>
          <p className="text-xs text-slate-500">{PERIOD_LABEL[p.budget.period]} · {p.range.label}</p>
        </div>
        <span className={clsx("chip shrink-0", statusCls)}>{status}</span>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xl font-extrabold tabular-nums">{formatRp(p.spent)}</p>
          <p className="text-xs text-slate-500">dari {formatRp(p.budget.amount)}</p>
        </div>
        <p className={clsx("text-2xl font-extrabold", p.pct >= 100 ? "text-expense" : p.pct >= 80 ? "text-amber-600" : "text-brand-600")}>
          {Math.round(p.pct)}%
        </p>
      </div>
      <div className="mt-3"><Progress value={p.pct} /></div>
      <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-xs text-slate-500">
        <span>{p.remaining >= 0 ? `Sisa ${formatRp(p.remaining)}` : `Lebih ${formatRp(-p.remaining)}`}</span>
        {p.daysLeft > 0 && p.remaining > 0 && <span>≈ {formatRp(p.perDay)}/hari · {p.daysLeft} hari lagi</span>}
      </div>
    </button>
  );
}

function BudgetForm({ initial, onClose }: { initial: Partial<Budget>; onClose: () => void }) {
  const { data: cats } = useData(getCategories);
  const [categoryId, setCategoryId] = useState(initial.category_id ?? "");
  const [amount, setAmount] = useState(initial.amount ?? 0);
  const [period, setPeriod] = useState<BudgetPeriod>(initial.period ?? "monthly");
  const [start, setStart] = useState(initial.start_date ?? today());
  const [end, setEnd] = useState(initial.end_date ?? today());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!categoryId) return setError("Pilih kategori.");
    if (amount <= 0) return setError("Nominal anggaran harus lebih dari 0.");
    if (period === "custom" && end < start) return setError("Tanggal akhir harus setelah tanggal mulai.");
    setSaving(true);
    try {
      await saveBudget({ id: initial.id, category_id: categoryId, amount, period, start_date: start, end_date: end });
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }
  async function remove() {
    if (!initial.id || !confirmDelete("anggaran ini")) return;
    await deleteBudget(initial.id);
    notifyChange();
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial.id ? "Ubah Anggaran" : "Buat Anggaran"}
      footer={
        <>
          {initial.id && <button className="btn-danger" onClick={remove} aria-label="Hapus"><Trash2 size={16} /></button>}
          <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
          <button className="btn-primary flex-1" onClick={submit} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className="label">Kategori pengeluaran</span>
          <div className="grid grid-cols-4 gap-2">
            {cats?.filter((c) => c.type === "expense").map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                className={clsx("flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-medium leading-tight",
                  categoryId === c.id ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30" : "border-slate-200 dark:border-slate-700")}
              >
                <span className="text-xl">{c.icon}</span>
                <span className="line-clamp-2 text-center">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
        <Field label="Batas anggaran"><MoneyInput value={amount} onChange={setAmount} large /></Field>
        <div>
          <span className="label">Periode</span>
          <Segmented
            className="w-full"
            value={period}
            onChange={setPeriod}
            options={(["weekly", "monthly", "yearly", "custom"] as BudgetPeriod[]).map((v) => ({ value: v, label: PERIOD_LABEL[v] }))}
          />
        </div>
        {period === "custom" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mulai"><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="Sampai"><input type="date" className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
        )}
        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}
