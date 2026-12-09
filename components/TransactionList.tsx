"use client";

import { ArrowLeftRight, HandCoins } from "lucide-react";
import { useTxForm } from "./TransactionForm";
import { IconBadge } from "./ui";
import { clsx, formatDayHeader, formatRp } from "@/lib/format";
import type { Transaction } from "@/lib/types";

/** Satu baris transaksi */
export function TxRow({ t, contextAccountId }: { t: Transaction; contextAccountId?: string }) {
  const { open } = useTxForm();
  const isTransfer = t.type === "transfer";
  // Di halaman detail akun, transfer masuk ditampilkan sebagai "+"
  const incoming = isTransfer && contextAccountId && t.to_account_id === contextAccountId;

  const title = isTransfer
    ? "Transfer"
    : t.debt
      ? `${t.debt.kind === "payable" ? "Hutang" : "Piutang"} · ${t.debt.person}`
      : t.category?.name ?? "Tanpa kategori";

  const subtitle = isTransfer
    ? `${t.account?.name ?? "?"} → ${t.to_account?.name ?? "?"}`
    : [t.account?.name, t.note].filter(Boolean).join(" · ");

  const sign = t.type === "income" || incoming ? "+" : isTransfer ? "" : "−";
  const color = t.type === "income" || incoming ? "text-income" : isTransfer ? "text-transfer" : "text-expense";

  return (
    <button
      onClick={() => open(t)}
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
    >
      {isTransfer ? (
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15">
          <ArrowLeftRight size={18} />
        </span>
      ) : t.debt ? (
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15">
          <HandCoins size={18} />
        </span>
      ) : (
        <IconBadge icon={t.category?.icon ?? "📦"} color={t.category?.color ?? "#64748b"} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{title}</p>
        <p className="truncate text-xs text-slate-500">{subtitle || "—"}</p>
      </div>
      <span className={clsx("shrink-0 text-sm font-bold tabular-nums", color)}>
        {sign}{formatRp(t.amount)}
      </span>
    </button>
  );
}

/** Daftar transaksi dikelompokkan per tanggal, lengkap dengan total harian */
export function TransactionList({ items, contextAccountId }: { items: Transaction[]; contextAccountId?: string }) {
  const groups = new Map<string, Transaction[]>();
  for (const t of items) {
    if (!groups.has(t.date)) groups.set(t.date, []);
    groups.get(t.date)!.push(t);
  }

  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([date, txs]) => {
        const net = txs.reduce((s, t) => (t.type === "income" ? s + t.amount : t.type === "expense" ? s - t.amount : s), 0);
        return (
          <div key={date}>
            <div className="mb-1 flex items-center justify-between px-2">
              <p className="text-xs font-semibold text-slate-500">{formatDayHeader(date)}</p>
              <p className={clsx("text-xs font-semibold tabular-nums", net >= 0 ? "text-income" : "text-expense")}>
                {net >= 0 ? "+" : "−"}{formatRp(Math.abs(net))}
              </p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {txs.map((t) => <TxRow key={t.id} t={t} contextAccountId={contextAccountId} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
