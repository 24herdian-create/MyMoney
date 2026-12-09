"use client";

import { createClient } from "./supabase/client";
import type {
  Account, Budget, Category, Debt, Goal, Profile, Transaction, TxType,
} from "./types";
import { DEFAULT_WIDGETS } from "./types";

const sb = () => createClient();

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
const num = (v: unknown) => Number(v ?? 0);

// ---------- PROFIL ----------
export async function getProfile(): Promise<Profile | null> {
  const { data: { user } } = await sb().auth.getUser();
  if (!user) return null;
  const p = check(await sb().from("profiles").select("*").eq("id", user.id).maybeSingle()) as Profile | null;
  if (!p) return null;
  return { ...p, dashboard_widgets: { ...DEFAULT_WIDGETS, ...(p.dashboard_widgets || {}) } };
}
export async function updateProfile(patch: Partial<Profile>) {
  const { data: { user } } = await sb().auth.getUser();
  if (!user) throw new Error("Belum login");
  check(await sb().from("profiles").update(patch).eq("id", user.id));
}

// ---------- AKUN / SUMBER DANA ----------
export async function getAccounts(includeArchived = false): Promise<Account[]> {
  let q = sb().from("account_balances").select("*").order("created_at");
  if (!includeArchived) q = q.eq("archived", false);
  const rows = check(await q) as Account[];
  return rows.map((a) => ({ ...a, balance: num(a.balance), initial_balance: num(a.initial_balance) }));
}
export async function saveAccount(a: Partial<Account>) {
  const { id, balance: _b, created_at: _c, ...payload } = a;
  void _b; void _c;
  if (id) check(await sb().from("accounts").update(payload).eq("id", id));
  else check(await sb().from("accounts").insert(payload));
}
export async function deleteAccount(id: string) {
  check(await sb().from("accounts").delete().eq("id", id));
}

// ---------- KATEGORI ----------
export async function getCategories(): Promise<Category[]> {
  return check(await sb().from("categories").select("*").order("name")) as Category[];
}
export async function saveCategory(c: Partial<Category>) {
  const { id, ...payload } = c;
  if (id) check(await sb().from("categories").update(payload).eq("id", id));
  else check(await sb().from("categories").insert(payload));
}
export async function deleteCategory(id: string) {
  check(await sb().from("categories").delete().eq("id", id));
}

// ---------- TRANSAKSI ----------
const TX_SELECT = `*,
  category:categories(id,name,icon,color),
  account:accounts!transactions_account_id_fkey(id,name,color),
  to_account:accounts!transactions_to_account_id_fkey(id,name,color),
  debt:debts(id,person,kind)`;

export interface TxFilter {
  start?: string;
  end?: string;
  type?: TxType | "";
  accountId?: string;
  categoryId?: string;
  search?: string;
  limit?: number;
  excludeDebt?: boolean;
}

const PAGE = 1000; // batas baris per permintaan di Supabase

export async function getTransactions(f: TxFilter = {}): Promise<Transaction[]> {
  const limit = f.limit ?? 20000;
  const out: Transaction[] = [];
  // Ambil per halaman 1000 baris sampai habis / mencapai limit
  for (let from = 0; from < limit; from += PAGE) {
    const to = Math.min(from + PAGE, limit) - 1;
    let q = sb().from("transactions").select(TX_SELECT)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (f.start) q = q.gte("date", f.start);
    if (f.end) q = q.lte("date", f.end);
    if (f.type) q = q.eq("type", f.type);
    if (f.accountId) q = q.or(`account_id.eq.${f.accountId},to_account_id.eq.${f.accountId}`);
    if (f.categoryId) q = q.eq("category_id", f.categoryId);
    if (f.search) q = q.ilike("note", `%${f.search.replace(/[%,()]/g, "")}%`);
    if (f.excludeDebt) q = q.is("debt_id", null);
    const rows = check(await q.range(from, to)) as Transaction[];
    out.push(...rows);
    if (rows.length < to - from + 1) break;
  }
  return out.map((t) => ({ ...t, amount: num(t.amount) }));
}

export type TxInput = Pick<Transaction, "type" | "amount" | "account_id" | "date"> &
  Partial<Pick<Transaction, "id" | "to_account_id" | "category_id" | "note" | "debt_id">>;

export async function saveTransaction(t: TxInput) {
  const { id, ...payload } = t;
  const clean = {
    ...payload,
    to_account_id: payload.type === "transfer" ? payload.to_account_id : null,
    category_id: payload.type === "transfer" ? null : payload.category_id ?? null,
  };
  if (id) check(await sb().from("transactions").update(clean).eq("id", id));
  else check(await sb().from("transactions").insert(clean));
}
export async function deleteTransaction(id: string) {
  check(await sb().from("transactions").delete().eq("id", id));
}

// ---------- ANGGARAN ----------
export async function getBudgets(): Promise<Budget[]> {
  const rows = check(await sb().from("budgets")
    .select("*, category:categories(id,name,icon,color)").order("created_at")) as Budget[];
  return rows.map((b) => ({ ...b, amount: num(b.amount) }));
}
export async function saveBudget(b: Partial<Budget>) {
  const { id, category: _c, ...payload } = b;
  void _c;
  if (payload.period !== "custom") { payload.start_date = null; payload.end_date = null; }
  if (id) check(await sb().from("budgets").update(payload).eq("id", id));
  else check(await sb().from("budgets").insert(payload));
}
export async function deleteBudget(id: string) {
  check(await sb().from("budgets").delete().eq("id", id));
}

// ---------- HUTANG & PIUTANG ----------
export async function getDebts(): Promise<Debt[]> {
  const rows = check(await sb().from("debts")
    .select("*, transactions(id,type,amount,date,account_id,note)")
    .order("created_at", { ascending: false })) as Debt[];
  return rows.map((d) => ({
    ...d,
    amount: num(d.amount),
    transactions: (d.transactions ?? []).map((t) => ({ ...t, amount: num(t.amount) })),
  }));
}

/** Total yang sudah dibayar/diterima kembali untuk sebuah hutang/piutang. */
export function debtPaid(d: Debt): number {
  // Hutang (payable) dibayar = pengeluaran; piutang (receivable) diterima = pemasukan
  const repayType = d.kind === "payable" ? "expense" : "income";
  return (d.transactions ?? [])
    .filter((t) => t.type === repayType)
    .reduce((s, t) => s + t.amount, 0);
}

export async function createDebt(
  d: Pick<Debt, "kind" | "person" | "amount" | "start_date" | "due_date" | "note">,
  accountId?: string
) {
  const row = check(await sb().from("debts").insert(d).select("id").single()) as { id: string };
  // Opsional: catat uang masuk/keluar di akun saat hutang/piutang dibuat
  if (accountId) {
    await saveTransaction({
      type: d.kind === "payable" ? "income" : "expense",
      amount: d.amount,
      account_id: accountId,
      date: d.start_date,
      debt_id: row.id,
      note: d.kind === "payable" ? `Pinjaman dari ${d.person}` : `Pinjaman ke ${d.person}`,
    });
  }
}
export async function updateDebt(id: string, patch: Partial<Debt>) {
  const { transactions: _t, ...p } = patch;
  void _t;
  check(await sb().from("debts").update(p).eq("id", id));
}
export async function addDebtPayment(d: Debt, amount: number, accountId: string, date: string, note?: string) {
  await saveTransaction({
    type: d.kind === "payable" ? "expense" : "income",
    amount,
    account_id: accountId,
    date,
    debt_id: d.id,
    note: note || (d.kind === "payable" ? `Bayar hutang ke ${d.person}` : `Terima piutang dari ${d.person}`),
  });
}
export async function deleteDebt(id: string) {
  check(await sb().from("debts").delete().eq("id", id));
}

// ---------- TARGET TABUNGAN ----------
export async function getGoals(): Promise<Goal[]> {
  const rows = check(await sb().from("goals").select("*").order("created_at")) as Goal[];
  return rows.map((g) => ({ ...g, target_amount: num(g.target_amount), saved_amount: num(g.saved_amount) }));
}
export async function saveGoal(g: Partial<Goal>) {
  const { id, ...payload } = g;
  if (id) check(await sb().from("goals").update(payload).eq("id", id));
  else check(await sb().from("goals").insert(payload));
}
export async function deleteGoal(id: string) {
  check(await sb().from("goals").delete().eq("id", id));
}

// ---------- EKSPOR CSV ----------
export function transactionsToCsv(txs: Transaction[]): string {
  const TYPE = { income: "Pemasukan", expense: "Pengeluaran", transfer: "Transfer" } as const;
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Tanggal", "Jenis", "Jumlah", "Akun", "Akun Tujuan", "Kategori", "Catatan"];
  const lines = txs.map((t) => [
    t.date, TYPE[t.type], t.amount, t.account?.name, t.to_account?.name,
    t.debt ? (t.debt.kind === "payable" ? "Hutang" : "Piutang") : t.category?.name, t.note,
  ].map(esc).join(","));
  return [head.map(esc).join(","), ...lines].join("\n");
}
export function downloadFile(name: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
