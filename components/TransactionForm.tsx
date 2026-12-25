"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { Field, Modal, MoneyInput, Segmented, ErrorBox, IconBadge } from "./ui";
import { deleteTransaction, getAccounts, getCategories, saveTransaction } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import { clsx, formatRp, today } from "@/lib/format";
import type { Transaction, TxType } from "@/lib/types";

type Defaults = Partial<Pick<Transaction, "type" | "account_id" | "category_id">>;

/* ---------- Context: buka form transaksi dari mana saja ---------- */
const Ctx = createContext<{ open: (tx?: Transaction | null, d?: Defaults) => void }>({ open: () => {} });
export const useTxForm = () => useContext(Ctx);

export function TxFormProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; tx: Transaction | null; d: Defaults }>({
    open: false, tx: null, d: {},
  });
  const open = useCallback((tx?: Transaction | null, d: Defaults = {}) => setState({ open: true, tx: tx ?? null, d }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      {state.open && <TransactionForm initial={state.tx} defaults={state.d} onClose={close} />}
    </Ctx.Provider>
  );
}

/* ---------- Form ---------- */
function TransactionForm({ initial, defaults, onClose }: { initial: Transaction | null; defaults: Defaults; onClose: () => void }) {
  const { data } = useData(async () => {
    const [accounts, categories] = await Promise.all([getAccounts(), getCategories()]);
    return { accounts, categories };
  });
  const accounts = data?.accounts ?? [];
  const categories = data?.categories ?? [];

  const [type, setType] = useState<TxType>(initial?.type ?? defaults.type ?? "expense");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [accountId, setAccountId] = useState(initial?.account_id ?? defaults.account_id ?? "");
  const [toAccountId, setToAccountId] = useState(initial?.to_account_id ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? defaults.category_id ?? "");
  const [date, setDate] = useState(initial?.date ?? today());
  const [note, setNote] = useState(initial?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDebt = !!initial?.debt_id;

  // Pilih akun pertama secara otomatis
  useEffect(() => {
    if (!accountId && accounts.length) setAccountId(accounts[0].id);
  }, [accounts, accountId]);

  const cats = categories.filter((c) => c.type === (type === "income" ? "income" : "expense"));

  async function submit() {
    setError(null);
    if (amount <= 0) return setError("Jumlah harus lebih dari 0.");
    if (!accountId) return setError("Pilih akun / sumber dana.");
    if (type === "transfer" && (!toAccountId || toAccountId === accountId))
      return setError("Pilih akun tujuan yang berbeda.");
    if (type !== "transfer" && !isDebt && !categoryId) return setError("Pilih kategori.");
    setSaving(true);
    try {
      await saveTransaction({
        id: initial?.id,
        type,
        amount,
        account_id: accountId,
        to_account_id: type === "transfer" ? toAccountId : null,
        category_id: type === "transfer" || isDebt ? null : categoryId,
        debt_id: initial?.debt_id ?? null,
        date,
        note: note.trim() || null,
      });
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!initial || !window.confirm("Hapus transaksi ini?")) return;
    setSaving(true);
    try {
      await deleteTransaction(initial.id);
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
      setSaving(false);
    }
  }

  const accent = type === "income" ? "bg-emerald-600 hover:bg-emerald-700" : type === "transfer" ? "bg-sky-600 hover:bg-sky-700" : "bg-rose-600 hover:bg-rose-700";

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? "Ubah Transaksi" : "Tambah Transaksi"}
      footer={
        <>
          {initial && (
            <button className="btn-danger" onClick={remove} disabled={saving} aria-label="Hapus">
              <Trash2 size={16} />
            </button>
          )}
          <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
          <button className={clsx("btn flex-1 text-white", accent)} onClick={submit} disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {isDebt ? (
          <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            Transaksi ini terhubung dengan catatan Hutang/Piutang <b>{initial?.debt?.person}</b>. Jenisnya tidak dapat diubah.
          </div>
        ) : (
          <Segmented
            className="w-full"
            value={type}
            onChange={(v) => { setType(v); setCategoryId(""); }}
            options={[
              { value: "expense", label: "Pengeluaran" },
              { value: "income", label: "Pemasukan" },
              { value: "transfer", label: "Transfer" },
            ]}
          />
        )}

        <Field label="Jumlah">
          <MoneyInput value={amount} onChange={setAmount} autoFocus={!initial} large />
        </Field>

        {type === "transfer" ? (
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
            <Field label="Dari">
              <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} />
            </Field>
            <ArrowRight className="mb-3 text-slate-400" size={18} />
            <Field label="Ke">
              <AccountSelect value={toAccountId} onChange={setToAccountId} accounts={accounts.filter((a) => a.id !== accountId)} placeholder="Pilih" />
            </Field>
          </div>
        ) : (
          <Field label={type === "income" ? "Masuk ke akun" : "Bayar dari akun"}>
            <AccountSelect value={accountId} onChange={setAccountId} accounts={accounts} />
          </Field>
        )}

        {type !== "transfer" && !isDebt && (
          <div>
            <span className="label">Kategori</span>
            <div className="grid grid-cols-4 gap-2">
              {cats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(c.id)}
                  className={clsx(
                    "flex flex-col items-center gap-1 rounded-xl border p-2 text-center text-[11px] font-medium leading-tight transition",
                    categoryId === c.id
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  )}
                >
                  <IconBadge icon={c.icon} color={c.color} size={32} />
                  <span className="line-clamp-2">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal">
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Catatan (opsional)">
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. Makan siang" />
          </Field>
        </div>

        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}

function AccountSelect({
  value, onChange, accounts, placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  accounts: { id: string; name: string; balance: number }[];
  placeholder?: string;
}) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name} · {formatRp(a.balance)}
        </option>
      ))}
    </select>
  );
}
