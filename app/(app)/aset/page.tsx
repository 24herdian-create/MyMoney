"use client";

import { useEffect, useState } from "react";
import { Archive, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteAccount, getAccounts, getDebts, getTransactions, saveAccount } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import { wealth } from "@/lib/stats";
import { clsx, formatRp } from "@/lib/format";
import { ACCOUNT_TYPES, type Account, type AccountType } from "@/lib/types";
import {
  ColorPicker, EmptyState, ErrorBox, Field, IconBadge, LoadingBlock, Modal, Money, MoneyInput, PageHeader, confirmDelete,
} from "@/components/ui";
import { CategoryDonut } from "@/components/Charts";
import { DateRangePicker } from "@/components/DateRangePicker";
import { makeRange, type DateRange } from "@/lib/periods";
import { TransactionList } from "@/components/TransactionList";

export default function AsetPage() {
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Partial<Account> | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const { data, loading, error } = useData(async () => {
    const [accounts, debts] = await Promise.all([getAccounts(true), getDebts()]);
    return { accounts, debts };
  });

  // Buka detail akun dari tautan beranda (/aset?akun=...)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("akun");
    if (id) setDetail(id);
  }, []);

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  const active = data.accounts.filter((a) => !a.archived);
  const archived = data.accounts.filter((a) => a.archived);
  const w = wealth(data.accounts, data.debts);

  const groups = ACCOUNT_TYPES.map((t) => {
    const items = active.filter((a) => a.type === t.value);
    return { ...t, items, total: items.filter((a) => a.include_in_total).reduce((s, a) => s + a.balance, 0) };
  }).filter((g) => g.items.length);

  const TYPE_COLORS: Record<AccountType, string> = {
    cash: "#10b981", bank: "#3b82f6", ewallet: "#8b5cf6", savings: "#ec4899",
    investment: "#f59e0b", property: "#14b8a6", receivable: "#64748b", other: "#94a3b8",
  };
  const donut = groups.filter((g) => g.total > 0).map((g) => ({ name: g.label, value: g.total, color: TYPE_COLORS[g.value] }));
  const detailAcc = data.accounts.find((a) => a.id === detail);

  return (
    <>
      <PageHeader
        title="Aset"
        subtitle="Total aset & sumber dana Anda"
        action={<button className="btn-primary" onClick={() => setEditing({ type: "bank", color: "#3b82f6", include_in_total: true, initial_balance: 0 })}><Plus size={16} /> Tambah Akun</button>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="card">
          <p className="card-title">Total Aset</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight min-[400px]:text-3xl"><Money value={w.totalAssets} /></p>
          <div className="mt-3 grid grid-cols-1 gap-1.5 text-xs">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10"><p className="text-slate-500">Piutang</p><p className="text-sm font-bold tabular-nums text-income">{formatRp(w.receivable)}</p></div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-3 py-2 dark:bg-rose-500/10"><p className="text-slate-500">Hutang</p><p className="text-sm font-bold tabular-nums text-expense">{formatRp(w.payable)}</p></div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800"><p className="text-slate-500">Bersih</p><p className="text-sm font-bold tabular-nums">{formatRp(w.netWorth)}</p></div>
          </div>
          {donut.length > 0 && (
            <>
              <CategoryDonut data={donut} height={200} />
              <div className="space-y-1.5">
                {donut.map((d) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="min-w-0 flex-1 truncate">{d.name}</span>
                    <span className="text-xs text-slate-500">{Math.round((d.value / donut.reduce((s, x) => s + x.value, 0)) * 100)}%</span>
                    <span className="shrink-0 text-right sm:w-32 font-semibold tabular-nums">{formatRp(d.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="space-y-4">
          {groups.length === 0 && <div className="card"><EmptyState icon="🏦" title="Belum ada akun" desc="Tambahkan rekening bank, e-wallet, atau investasi Anda." /></div>}
          {groups.map((g) => (
            <div key={g.value} className="card">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-bold">{g.icon} {g.label}</h2>
                <span className="text-sm font-bold tabular-nums">{formatRp(g.total)}</span>
              </div>
              <div className="-mx-2 divide-y divide-slate-100 dark:divide-slate-800/70">
                {g.items.map((a) => <AccountRow key={a.id} a={a} onClick={() => setDetail(a.id)} onEdit={() => setEditing(a)} />)}
              </div>
            </div>
          ))}
          {archived.length > 0 && (
            <div className="card">
              <button className="flex w-full items-center justify-between text-sm font-semibold text-slate-500" onClick={() => setShowArchived((v) => !v)}>
                <span className="flex items-center gap-2"><Archive size={16} /> Diarsipkan ({archived.length})</span>
                <span>{showArchived ? "Sembunyikan" : "Tampilkan"}</span>
              </button>
              {showArchived && (
                <div className="-mx-2 mt-2 divide-y divide-slate-100 opacity-70 dark:divide-slate-800/70">
                  {archived.map((a) => <AccountRow key={a.id} a={a} onClick={() => setDetail(a.id)} onEdit={() => setEditing(a)} />)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {detailAcc && (
        <AccountDetail account={detailAcc} onClose={() => setDetail(null)} onEdit={() => { setEditing(detailAcc); setDetail(null); }} />
      )}
      {editing && <AccountForm initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function AccountRow({ a, onClick, onEdit }: { a: Account; onClick: () => void; onEdit: () => void }) {
  const t = ACCOUNT_TYPES.find((x) => x.value === a.type);
  return (
    <div className="flex items-center gap-1">
      {/* Klik baris → detail & riwayat transaksi akun */}
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60">
        <IconBadge icon={t?.icon ?? "💳"} color={a.color} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{a.name}</p>
          {!a.include_in_total && <p className="text-[11px] text-slate-400">Tidak dihitung di total</p>}
        </div>
        <span className={clsx("shrink-0 text-sm font-bold tabular-nums", a.balance < 0 && "text-expense")}>{formatRp(a.balance)}</span>
      </button>
      {/* v2.2: tombol ubah akun langsung terlihat di setiap baris */}
      <button
        onClick={onEdit}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-brand-700 dark:hover:bg-slate-800"
        aria-label={`Ubah akun ${a.name}`}
        title="Ubah akun"
      >
        <Pencil size={16} />
      </button>
    </div>
  );
}

function AccountDetail({ account, onClose, onEdit }: { account: Account; onClose: () => void; onEdit: () => void }) {
  // v2.1: riwayat akun bisa difilter dengan rentang tanggal
  const [range, setRange] = useState<DateRange>(() => makeRange("3m"));
  const { data: txs, loading } = useData(
    () => getTransactions({ accountId: account.id, start: range.start, end: range.end }),
    [account.id, range.start, range.end]
  );
  const list = txs ?? [];
  // Uang masuk = pemasukan + transfer masuk; keluar = pengeluaran + transfer keluar
  const moneyIn = list.reduce((s, t) => s + (t.type === "income" || (t.type === "transfer" && t.to_account_id === account.id) ? t.amount : 0), 0);
  const moneyOut = list.reduce((s, t) => s + (t.type === "expense" || (t.type === "transfer" && t.account_id === account.id) ? t.amount : 0), 0);

  return (
    <Modal open onClose={onClose} title={account.name} wide footer={<button className="btn-outline flex-1" onClick={onEdit}><Pencil size={16} /> Ubah akun</button>}>
      <div className="relative mb-4 rounded-2xl p-4 text-white" style={{ background: account.color }}>
        <button
          onClick={onEdit}
          className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30"
        >
          <Pencil size={14} /> Ubah
        </button>
        <p className="text-xs opacity-90">{ACCOUNT_TYPES.find((t) => t.value === account.type)?.label}</p>
        <p className="mt-1 text-2xl font-extrabold">{formatRp(account.balance)}</p>
        <p className="mt-1 text-xs opacity-80">Saldo awal {formatRp(account.initial_balance)}</p>
      </div>
      <DateRangePicker value={range} onChange={setRange} className="mb-3" />
      <div className="mb-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 px-2 py-2 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500">Uang masuk</p>
          <p className="text-sm font-bold tabular-nums text-income">{formatRp(moneyIn)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 px-2 py-2 dark:bg-slate-800/60">
          <p className="text-[11px] text-slate-500">Uang keluar</p>
          <p className="text-sm font-bold tabular-nums text-expense">{formatRp(moneyOut)}</p>
        </div>
      </div>
      <p className="mb-2 text-sm font-semibold">{list.length} transaksi</p>
      {loading && !txs ? <LoadingBlock /> : !list.length ? <EmptyState icon="🧾" title="Tidak ada transaksi di rentang ini" /> : <TransactionList items={list} contextAccountId={account.id} />}
    </Modal>
  );
}

function AccountForm({ initial, onClose }: { initial: Partial<Account>; onClose: () => void }) {
  const isEdit = !!initial.id;
  const [name, setName] = useState(initial.name ?? "");
  const [type, setType] = useState<AccountType>(initial.type ?? "bank");
  const [color, setColor] = useState(initial.color ?? "#3b82f6");
  // Saat edit, pengguna mengisi saldo SAAT INI; saldo awal disesuaikan otomatis
  const [balance, setBalance] = useState(isEdit ? initial.balance ?? 0 : initial.initial_balance ?? 0);
  const [negative, setNegative] = useState((isEdit ? initial.balance ?? 0 : 0) < 0);
  const [include, setInclude] = useState(initial.include_in_total ?? true);
  const [archived, setArchived] = useState(initial.archived ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) return setError("Nama akun wajib diisi.");
    setSaving(true);
    setError(null);
    const target = negative ? -Math.abs(balance) : Math.abs(balance);
    const initial_balance = isEdit
      ? (initial.initial_balance ?? 0) + (target - (initial.balance ?? 0))
      : target;
    try {
      await saveAccount({ id: initial.id, name: name.trim(), type, color, initial_balance, include_in_total: include, archived });
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }

  async function remove() {
    if (!initial.id || !confirmDelete(`akun "${initial.name}" beserta SEMUA transaksinya`)) return;
    try {
      await deleteAccount(initial.id);
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Ubah Akun" : "Tambah Akun"}
      footer={
        <>
          {isEdit && <button className="btn-danger" onClick={remove} aria-label="Hapus"><Trash2 size={16} /></button>}
          <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
          <button className="btn-primary flex-1" onClick={submit} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nama akun">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. BCA, GoPay, Reksa Dana" autoFocus />
        </Field>
        <div>
          <span className="label">Jenis</span>
          <div className="grid grid-cols-2 gap-2">
            {ACCOUNT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={clsx("flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold",
                  type === t.value ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30" : "border-slate-200 dark:border-slate-700")}
              >
                <span className="text-lg">{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
        </div>
        <Field label={isEdit ? "Saldo saat ini" : "Saldo awal"} hint={isEdit ? "Mengubah angka ini akan menyesuaikan saldo tanpa membuat transaksi." : undefined}>
          <MoneyInput value={Math.abs(balance)} onChange={setBalance} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={negative} onChange={(e) => setNegative(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
          Saldo minus (mis. kartu kredit / paylater)
        </label>
        <div>
          <span className="label">Warna</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={include} onChange={(e) => setInclude(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
          Hitung dalam Total Aset
        </label>
        {isEdit && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
            Arsipkan (sembunyikan dari daftar & pilihan transaksi)
          </label>
        )}
        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}
