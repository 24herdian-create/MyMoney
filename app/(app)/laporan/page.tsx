"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { getTransactions } from "@/lib/api";
import { useData } from "@/lib/hooks";
import { getRange, loadSavedRange, makeRange, previousRange, rangeLabel, saveRange, type DateRange } from "@/lib/periods";
import { GRANULARITY_LABEL, byCategory, dailySeries, monthlySeries, rangeSeries, sumFlow } from "@/lib/stats";
import { clsx, formatRp, fromDateStr } from "@/lib/format";
import { EmptyState, ErrorBox, LoadingBlock, PageHeader, Segmented } from "@/components/ui";
import { CategoryDonut, DailyTrend, IncomeExpenseChart } from "@/components/Charts";
import { DateRangePicker } from "@/components/DateRangePicker";

export default function LaporanPage() {
  const [mode, setMode] = useState<"month" | "year" | "custom">("month");
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState<DateRange>(() => makeRange("3m"));
  useEffect(() => setCustom(loadSavedRange("laporan", makeRange("3m"))), []);
  const changeCustom = (r: DateRange) => { setCustom(r); saveRange("laporan", r); };

  // Kustom: dibandingkan dengan rentang sepanjang yang sama tepat sebelumnya
  const range = mode === "custom"
    ? { start: custom.start, end: custom.end, label: rangeLabel(custom.start, custom.end) }
    : getRange(mode, offset);
  const prev = mode === "custom" ? previousRange(custom.start, custom.end) : getRange(mode, offset - 1);

  const { data, loading, error } = useData(async () => {
    const [cur, before] = await Promise.all([
      getTransactions({ start: range.start, end: range.end, excludeDebt: true }),
      getTransactions({ start: prev.start, end: prev.end, excludeDebt: true }),
    ]);
    return { cur, before };
  }, [range.start, range.end]);

  const cur = data?.cur ?? [];
  const flow = sumFlow(cur);
  const flowPrev = sumFlow(data?.before ?? []);
  const expCats = byCategory(cur, "expense");
  const incCats = byCategory(cur, "income");
  const savingRate = flow.income > 0 ? (flow.net / flow.income) * 100 : 0;
  const diff = (a: number, b: number) => (b === 0 ? null : ((a - b) / b) * 100);

  return (
    <>
      <PageHeader title="Laporan" subtitle="Analisis pemasukan & pengeluaran" />

      <div className="card mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            value={mode}
            onChange={(v) => { setMode(v); setOffset(0); }}
            options={[{ value: "month", label: "Bulanan" }, { value: "year", label: "Tahunan" }, { value: "custom", label: "Kustom" }]}
          />
          {mode !== "custom" ? (
            <div className="flex w-full items-center justify-between gap-1 sm:w-auto">
              <button className="btn-ghost px-2" onClick={() => setOffset((o) => o - 1)} aria-label="Sebelumnya"><ChevronLeft size={18} /></button>
              <span className="min-w-[130px] text-center text-sm font-bold">{range.label}</span>
              <button className="btn-ghost px-2" onClick={() => setOffset((o) => o + 1)} aria-label="Berikutnya"><ChevronRight size={18} /></button>
            </div>
          ) : (
            <span className="text-xs text-slate-500">Dibandingkan dengan {rangeLabel(prev.start, prev.end)}</span>
          )}
        </div>
        {mode === "custom" && <DateRangePicker value={custom} onChange={changeCustom} />}
      </div>

      {error ? <ErrorBox message={error} /> : loading && !data ? <LoadingBlock /> : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Pemasukan" value={flow.income} change={diff(flow.income, flowPrev.income)} cls="text-income" goodUp />
            <Kpi label="Pengeluaran" value={flow.expense} change={diff(flow.expense, flowPrev.expense)} cls="text-expense" />
            <Kpi label="Selisih (tabungan)" value={flow.net} cls={flow.net >= 0 ? "text-income" : "text-expense"} />
            <div className="card">
              <p className="card-title">Rasio menabung</p>
              <p className={clsx("mt-1 text-xl font-extrabold", savingRate >= 20 ? "text-income" : savingRate >= 0 ? "text-amber-600" : "text-expense")}>{Math.round(savingRate)}%</p>
              <p className="text-xs text-slate-500">Ideal ≥ 20% dari pemasukan</p>
            </div>
          </div>

          <div className="card">
            {mode === "custom" ? (() => {
              const series = rangeSeries(cur, range.start, range.end);
              return (
                <>
                  <h2 className="mb-3 font-bold">Tren {GRANULARITY_LABEL[series.granularity]}</h2>
                  {series.granularity === "day"
                    ? <DailyTrend data={series.data} />
                    : <IncomeExpenseChart data={series.data} />}
                </>
              );
            })() : (
              <>
                <h2 className="mb-3 font-bold">{mode === "month" ? "Tren harian" : "Per bulan"}</h2>
                {mode === "month"
                  ? <DailyTrend data={dailySeries(cur, range.start, range.end)} />
                  : <IncomeExpenseChart data={monthlySeries(cur, 12, fromDateStr(range.end))} />}
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <CategoryCard title="Pengeluaran per kategori" items={expCats} total={flow.expense} />
            <CategoryCard title="Pemasukan per kategori" items={incCats} total={flow.income} />
          </div>
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, change, cls, goodUp }: { label: string; value: number; change?: number | null; cls: string; goodUp?: boolean }) {
  const up = (change ?? 0) >= 0;
  const good = goodUp ? up : !up;
  return (
    <div className="card">
      <p className="card-title">{label}</p>
      <p className={clsx("mt-1 text-sm font-extrabold tracking-tight tabular-nums min-[360px]:text-base [overflow-wrap:anywhere] sm:text-xl", cls)}>{formatRp(value)}</p>
      {change !== undefined && change !== null && (
        <p className={clsx("mt-0.5 flex items-center gap-1 text-xs font-semibold", good ? "text-income" : "text-expense")}>
          {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {Math.abs(Math.round(change))}% vs periode sebelumnya
        </p>
      )}
    </div>
  );
}

function CategoryCard({ title, items, total }: { title: string; items: ReturnType<typeof byCategory>; total: number }) {
  return (
    <div className="card">
      <h2 className="mb-3 font-bold">{title}</h2>
      {!items.length ? <EmptyState icon="📊" title="Belum ada data" /> : (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <CategoryDonut data={items} height={180} />
          <div className="space-y-2.5">
            {items.map((c) => (
              <div key={c.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{c.icon} {c.name} <span className="text-xs text-slate-400">· {c.count}x</span></span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatRp(c.value)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full" style={{ width: `${(c.value / total) * 100}%`, background: c.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
