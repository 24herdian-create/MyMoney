"use client";

import { useState } from "react";
import { CalendarClock, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { addDebtPayment, createDebt, debtPaid, deleteDebt, getAccounts, getDebts, updateDebt } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import { clsx, daysBetween, formatDate, formatRp, today } from "@/lib/format";
import type { Debt, DebtKind } from "@/lib/types";
import {
  EmptyState, ErrorBox, Field, LoadingBlock, Modal, MoneyInput, PageHeader, Progress, Segmented, confirmDelete,
} from "@/components/ui";
import { DateRangePicker } from "@/components/DateRangePicker";
import { makeRange, type DateRange } from "@/lib/periods";

type Filter = "active" | "paid" | "all";

export default function HutangPage() {
  const [kind, setKind] = useState<DebtKind>("payable");
  const [filter, setFilter] = useState<Filter>("active");
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  // v2.1: filter berdasarkan tanggal pinjam atau tanggal jatuh tempo
  const [dateField, setDateField] = useState<"none" | "start_date" | "due_date">("none");
  const [range, setRange] = useState<DateRange>(() => makeRange("this_year"));
  const { data, loading, error } = useData(getDebts);

  const all = data ?? [];
  const ofKind = all.filter((d) => d.kind === kind);
  const left = (d: Debt) => Math.max(0, d.amount - debtPaid(d));
  const inRange = (d: Debt) => {
    if (dateField === "none") return true;
    const v = dateField === "due_date" ? d.due_date : d.start_date;
    return !!v && v >= range.start && v <= range.end;
  };
  const list = ofKind
    .filter((d) => (filter === "all" ? true : filter === "paid" ? left(d) === 0 : left(d) > 0))
    .filter(inRange);
  const totalPayable = all.filter((d) => d.kind === "payable").reduce((s, d) => s + left(d), 0);
  const totalReceivable = all.filter((d) => d.kind === "receivable").reduce((s, d) => s + left(d), 0);
  const detail = all.find((d) => d.id === detailId);

  return (
    <>
      <PageHeader
        title="Hutang & Piutang"
        subtitle="Catat pinjaman, cicilan, dan tagihan ke orang lain"
        action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Catat Baru</button>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button onClick={() => setKind("payable")} className={clsx("card text-left transition", kind === "payable" && "ring-2 ring-rose-400")}>
          <p className="text-xs font-semibold text-slate-500">Hutang saya (harus dibayar)</p>
          <p className="mt-1 text-xl font-extrabold text-expense tabular-nums sm:text-2xl">{formatRp(totalPayable)}</p>
        </button>
        <button onClick={() => setKind("receivable")} className={clsx("card text-left transition", kind === "receivable" && "ring-2 ring-emerald-400")}>
          <p className="text-xs font-semibold text-slate-500">Piutang (akan diterima)</p>
          <p className="mt-1 text-xl font-extrabold text-income tabular-nums sm:text-2xl">{formatRp(totalReceivable)}</p>
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Segmented value={kind} onChange={setKind} options={[{ value: "payable", label: "Hutang" }, { value: "receivable", label: "Piutang" }]} />
        <Segmented value={filter} onChange={setFilter} options={[{ value: "active", label: "Belum lunas" }, { value: "paid", label: "Lunas" }, { value: "all", label: "Semua" }]} />
      </div>

      <div className="card mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-[180px] flex-1 sm:flex-none">
          <span className="label">Filter tanggal</span>
          <select className="input" value={dateField} onChange={(e) => setDateField(e.target.value as typeof dateField)}>
            <option value="none">Semua tanggal</option>
            <option value="start_date">Tanggal pinjam</option>
            <option value="due_date">Tanggal jatuh tempo</option>
          </select>
        </label>
        {dateField !== "none" && <DateRangePicker value={range} onChange={setRange} className="flex-1" />}
      </div>

      {error ? <ErrorBox message={error} /> : loading && !data ? <LoadingBlock /> : list.length === 0 ? (
        <div className="card"><EmptyState icon={kind === "payable" ? "🤲" : "🤝"} title={kind === "payable" ? "Tidak ada hutang" : "Tidak ada piutang"} desc="Catat pinjaman agar tidak lupa membayar / menagih." /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => {
            const paid = debtPaid(d);
            const rest = left(d);
            const pct = (paid / d.amount) * 100;
            const overdue = rest > 0 && d.due_date && d.due_date < today();
            const soon = rest > 0 && d.due_date && !overdue && daysBetween(today(), d.due_date) <= 7;
            return (
              <button key={d.id} onClick={() => setDetailId(d.id)} className="card text-left transition hover:border-brand-500">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{d.person}</p>
                    <p className="truncate text-xs text-slate-500">{d.note || (d.kind === "payable" ? "Hutang" : "Piutang")}</p>
                  </div>
                  {rest === 0 ? (
                    <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 size={12} /> Lunas</span>
                  ) : overdue ? (
                    <span className="chip bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Terlambat</span>
                  ) : soon ? (
                    <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Segera</span>
                  ) : null}
                </div>
                <p className="mt-3 text-xs text-slate-500">Sisa</p>
                <p className={clsx("text-xl font-extrabold tabular-nums", d.kind === "payable" ? "text-expense" : "text-income")}>{formatRp(rest)}</p>
                <div className="mt-3"><Progress value={pct} color="#059669" /></div>
                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>{formatRp(paid)} / {formatRp(d.amount)}</span>
                  {d.due_date && <span className="flex items-center gap-1"><CalendarClock size={12} /> {formatDate(d.due_date)}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {creating && <DebtForm defaultKind={kind} onClose={() => setCreating(false)} />}
      {detail && <DebtDetail debt={detail} onClose={() => setDetailId(null)} />}
    </>
  );
}

function DebtForm({ defaultKind, onClose }: { defaultKind: DebtKind; onClose: () => void }) {
  const { data: accounts } = useData(() => getAccounts());
  const [kind, setKind] = useState<DebtKind>(defaultKind);
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState(0);
  const [start, setStart] = useState(today());
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [record, setRecord] = useState(true);
  const [accountId, setAccountId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!person.trim()) return setError("Isi nama orang / lembaga.");
    if (amount <= 0) return setError("Nominal harus lebih dari 0.");
    const acc = accountId || accounts?.[0]?.id;
    if (record && !acc) return setError("Pilih akun.");
    setSaving(true);
    try {
      await createDebt({ kind, person: person.trim(), amount, start_date: start, due_date: due || null, note: note.trim() || null }, record ? acc : undefined);
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Catat Hutang / Piutang"
      footer={<><button className="btn-outline flex-1" onClick={onClose}>Batal</button><button className="btn-primary flex-1" onClick={submit} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button></>}
    >
      <div className="space-y-4">
        <Segmented className="w-full" value={kind} onChange={setKind} options={[{ value: "payable", label: "Saya berhutang" }, { value: "receivable", label: "Orang berhutang ke saya" }]} />
        <Field label={kind === "payable" ? "Pemberi pinjaman" : "Peminjam"}>
          <input className="input" value={person} onChange={(e) => setPerson(e.target.value)} placeholder="mis. Budi, Bank XYZ, Kredivo" autoFocus />
        </Field>
        <Field label="Jumlah"><MoneyInput value={amount} onChange={setAmount} large /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal"><input type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Jatuh tempo (opsional)"><input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        <Field label="Catatan (opsional)"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. cicilan HP 12x" /></Field>
        <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
          <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
          <span>
            {kind === "payable" ? "Uang pinjaman masuk ke akun saya" : "Uang dipinjamkan dari akun saya"}
            <span className="block text-xs text-slate-500">Saldo akun ikut berubah, tetapi tidak dihitung sebagai pemasukan/pengeluaran.</span>
          </span>
        </label>
        {record && (
          <Field label="Akun">
            <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts?.map((a) => <option key={a.id} value={a.id}>{a.name} · {formatRp(a.balance)}</option>)}
            </select>
          </Field>
        )}
        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}

function DebtDetail({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const { data: accounts } = useData(() => getAccounts());
  const paid = debtPaid(debt);
  const rest = Math.max(0, debt.amount - paid);
  const [amount, setAmount] = useState(rest);
  const [accountId, setAccountId] = useState("");
  const [date, setDate] = useState(today());
  const [due, setDue] = useState(debt.due_date ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const repayType = debt.kind === "payable" ? "expense" : "income";
  const payments = (debt.transactions ?? []).filter((t) => t.type === repayType).sort((a, b) => b.date.localeCompare(a.date));
  const accName = (id: string) => accounts?.find((a) => a.id === id)?.name ?? "—";

  async function pay() {
    const acc = accountId || accounts?.[0]?.id;
    if (amount <= 0) return setError("Nominal harus lebih dari 0.");
    if (!acc) return setError("Pilih akun.");
    setSaving(true);
    setError(null);
    try {
      await addDebtPayment(debt, amount, acc, date);
      notifyChange();
      setAmount(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }
  async function saveDue() {
    await updateDebt(debt.id, { due_date: due || null });
    notifyChange();
  }
  async function remove() {
    if (!confirmDelete(`catatan ini beserta semua transaksi pembayarannya`)) return;
    await deleteDebt(debt.id);
    notifyChange();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={`${debt.kind === "payable" ? "Hutang ke" : "Piutang dari"} ${debt.person}`}
      footer={<button className="btn-danger w-full" onClick={remove}><Trash2 size={16} /> Hapus catatan</button>}>
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500">Total</p><p className="text-sm font-bold">{formatRp(debt.amount)}</p></div>
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500">{debt.kind === "payable" ? "Dibayar" : "Diterima"}</p><p className="text-sm font-bold text-income">{formatRp(paid)}</p></div>
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500">Sisa</p><p className="text-sm font-bold text-expense">{formatRp(rest)}</p></div>
        </div>
        <Progress value={(paid / debt.amount) * 100} color="#059669" />

        {rest > 0 && (
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <p className="text-sm font-bold">{debt.kind === "payable" ? "Bayar cicilan / pelunasan" : "Terima pembayaran"}</p>
            <MoneyInput value={amount} onChange={setAmount} />
            <div className="grid grid-cols-2 gap-2">
              <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {error && <ErrorBox message={error} />}
            <button className="btn-primary w-full" onClick={pay} disabled={saving}>{saving ? "Menyimpan..." : "Catat pembayaran"}</button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <Field label="Jatuh tempo"><input type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          <button className="btn-outline" onClick={saveDue}>Simpan</button>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold">Riwayat pembayaran</p>
          {payments.length === 0 ? <p className="text-sm text-slate-500">Belum ada pembayaran.</p> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2 text-sm">
                  <div><p className="font-semibold">{formatDate(t.date)}</p><p className="text-xs text-slate-500">{accName(t.account_id)}</p></div>
                  <span className="font-bold tabular-nums text-income">{formatRp(t.amount)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-slate-400">Untuk mengubah/menghapus pembayaran, buka transaksinya di menu Transaksi.</p>
        </div>
      </div>
    </Modal>
  );
}
