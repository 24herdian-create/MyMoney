"use client";

import { getBudgets, getTransactions } from "./api";
import { budgetRange, daysLeft, rangeLabel, type Range } from "./periods";
import type { Budget } from "./types";

export interface BudgetProgress {
  budget: Budget;
  range: Range;
  spent: number;
  remaining: number;
  pct: number;
  daysLeft: number;
  perDay: number; // sisa yang aman dibelanjakan per hari
}

/**
 * Ambil semua anggaran beserta realisasi pengeluarannya.
 * - Tanpa `override`: memakai periode masing-masing anggaran (geser dengan `offset`).
 * - Dengan `override` (v2.1): semua anggaran dihitung pada rentang tanggal yang dipilih pengguna.
 */
export async function loadBudgetProgress(
  offset = 0,
  override?: { start: string; end: string }
): Promise<BudgetProgress[]> {
  const budgets = await getBudgets();
  if (!budgets.length) return [];
  const ranges = budgets.map((b) =>
    override
      ? { start: override.start, end: override.end, label: rangeLabel(override.start, override.end) }
      : budgetRange(b, offset)
  );
  const start = ranges.map((r) => r.start).sort()[0];
  const end = ranges.map((r) => r.end).sort().at(-1)!;
  const txs = await getTransactions({ start, end, type: "expense", excludeDebt: true });

  return budgets.map((b, i) => {
    const r = ranges[i];
    const spent = txs
      .filter((t) => t.category_id === b.category_id && t.date >= r.start && t.date <= r.end)
      .reduce((s, t) => s + t.amount, 0);
    const remaining = b.amount - spent;
    const dl = daysLeft(r);
    return {
      budget: b,
      range: r,
      spent,
      remaining,
      pct: (spent / b.amount) * 100,
      daysLeft: dl,
      perDay: dl > 0 && remaining > 0 ? remaining / dl : 0,
    };
  });
}
