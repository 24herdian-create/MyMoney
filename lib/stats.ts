import { fromDateStr, shortMonth, toDateStr } from "./format";
import type { Account, Debt, Transaction } from "./types";
import { debtPaid } from "./api";

/** Transaksi yang dihitung sebagai pemasukan/pengeluaran (bukan transfer & bukan hutang) */
export const isFlow = (t: Transaction) => t.type !== "transfer" && !t.debt_id;

export function sumFlow(txs: Transaction[]) {
  let income = 0, expense = 0;
  for (const t of txs) {
    if (!isFlow(t)) continue;
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

/** Seri bulanan untuk n bulan terakhir (berakhir di bulan ref) */
export function monthlySeries(txs: Transaction[], n = 6, ref = new Date()) {
  const out: { key: string; label: string; income: number; expense: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
    out.push({ key: toDateStr(d).slice(0, 7), label: shortMonth(d.getMonth()), income: 0, expense: 0 });
  }
  const idx = new Map(out.map((o, i) => [o.key, i]));
  for (const t of txs) {
    if (!isFlow(t)) continue;
    const i = idx.get(t.date.slice(0, 7));
    if (i === undefined) continue;
    if (t.type === "income") out[i].income += t.amount;
    else out[i].expense += t.amount;
  }
  return out;
}

/** Seri harian dalam rentang tanggal */
export function dailySeries(txs: Transaction[], start: string, end: string) {
  const out: { key: string; label: string; income: number; expense: number }[] = [];
  const d = fromDateStr(start);
  const e = fromDateStr(end);
  while (d <= e) {
    out.push({ key: toDateStr(d), label: String(d.getDate()), income: 0, expense: 0 });
    d.setDate(d.getDate() + 1);
  }
  const idx = new Map(out.map((o, i) => [o.key, i]));
  for (const t of txs) {
    if (!isFlow(t)) continue;
    const i = idx.get(t.date);
    if (i === undefined) continue;
    if (t.type === "income") out[i].income += t.amount;
    else out[i].expense += t.amount;
  }
  return out;
}

/** Total per kategori (diurutkan terbesar) */
export function byCategory(txs: Transaction[], type: "income" | "expense") {
  const m = new Map<string, { name: string; value: number; color: string; icon: string; count: number }>();
  for (const t of txs) {
    if (!isFlow(t) || t.type !== type) continue;
    const k = t.category?.id ?? "none";
    const cur = m.get(k) ?? {
      name: t.category?.name ?? "Tanpa kategori",
      color: t.category?.color ?? "#94a3b8",
      icon: t.category?.icon ?? "📦",
      value: 0,
      count: 0,
    };
    cur.value += t.amount;
    cur.count += 1;
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.value - a.value);
}

/** Ringkasan aset & kekayaan bersih */
export function wealth(accounts: Account[], debts: Debt[]) {
  const counted = accounts.filter((a) => a.include_in_total && !a.archived);
  const totalAssets = counted.reduce((s, a) => s + a.balance, 0);
  let payable = 0, receivable = 0;
  for (const d of debts) {
    const left = Math.max(0, d.amount - debtPaid(d));
    if (d.kind === "payable") payable += left;
    else receivable += left;
  }
  return { totalAssets, payable, receivable, netWorth: totalAssets + receivable - payable };
}
