"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { deleteGoal, getAccounts, getGoals, saveGoal } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import { daysBetween, formatDate, formatRp, today } from "@/lib/format";
import type { Account, Goal } from "@/lib/types";
import {
  EmojiPicker, EmptyState, ErrorBox, Field, LoadingBlock, Modal, MoneyInput, PageHeader, Progress, confirmDelete,
} from "@/components/ui";

export default function TargetPage() {
  const [editing, setEditing] = useState<Partial<Goal> | null>(null);
  const [topUp, setTopUp] = useState<Goal | null>(null);
  const { data, loading, error } = useData(async () => {
    const [goals, accounts] = await Promise.all([getGoals(), getAccounts()]);
    return { goals, accounts };
  });

  const savedOf = (g: Goal, accounts: Account[]) =>
    g.account_id ? accounts.find((a) => a.id === g.account_id)?.balance ?? 0 : g.saved_amount;

  return (
    <>
      <PageHeader
        title="Target Tabungan"
        subtitle="Menabung untuk dana darurat, liburan, gadget, dll."
        action={<button className="btn-primary" onClick={() => setEditing({ icon: "🎯" })}><Plus size={16} /> Target Baru</button>}
      />
      {error ? <ErrorBox message={error} /> : loading && !data ? <LoadingBlock /> : !data?.goals.length ? (
        <div className="card"><EmptyState icon="🐷" title="Belum ada target" desc="Contoh: Dana darurat Rp30.000.000 sebelum Desember." action={<button className="btn-primary" onClick={() => setEditing({ icon: "🎯" })}>Buat target</button>} /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.goals.map((g) => {
            const saved = savedOf(g, data.accounts);
            const pct = (saved / g.target_amount) * 100;
            const rest = Math.max(0, g.target_amount - saved);
            const days = g.deadline ? daysBetween(today(), g.deadline) : null;
            const months = days !== null ? Math.max(1, Math.ceil(days / 30)) : null;
            return (
              <div key={g.id} className="card">
                <button className="w-full text-left" onClick={() => setEditing(g)}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl dark:bg-brand-900/30">{g.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{g.name}</p>
                      <p className="text-xs text-slate-500">
                        {g.account_id ? `Terhubung: ${data.accounts.find((a) => a.id === g.account_id)?.name ?? "-"}` : "Diisi manual"}
                        {g.deadline && ` · ${formatDate(g.deadline)}`}
                      </p>
                    </div>
                    <span className="text-lg font-extrabold text-brand-600">{Math.min(100, Math.round(pct))}%</span>
                  </div>
                  <p className="mt-4 text-xl font-extrabold tabular-nums">{formatRp(saved)}</p>
                  <p className="text-xs text-slate-500">dari {formatRp(g.target_amount)}</p>
                  <div className="mt-3"><Progress value={pct} color="#059669" /></div>
                  <p className="mt-2 text-xs text-slate-500">
                    {rest === 0 ? "🎉 Target tercapai!" : days !== null && days < 0 ? `Lewat tenggat · kurang ${formatRp(rest)}` : months ? `Sisihkan ≈ ${formatRp(rest / months)}/bulan` : `Kurang ${formatRp(rest)}`}
                  </p>
                </button>
                {!g.account_id && rest > 0 && (
                  <button className="btn-outline mt-3 w-full" onClick={() => setTopUp(g)}><Plus size={16} /> Tambah dana</button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {editing && <GoalForm initial={editing} accounts={data?.accounts ?? []} onClose={() => setEditing(null)} />}
      {topUp && <TopUpForm goal={topUp} onClose={() => setTopUp(null)} />}
    </>
  );
}

function GoalForm({ initial, accounts, onClose }: { initial: Partial<Goal>; accounts: Account[]; onClose: () => void }) {
  const [name, setName] = useState(initial.name ?? "");
  const [icon, setIcon] = useState(initial.icon ?? "🎯");
  const [target, setTarget] = useState(initial.target_amount ?? 0);
  const [saved, setSaved] = useState(initial.saved_amount ?? 0);
  const [accountId, setAccountId] = useState(initial.account_id ?? "");
  const [deadline, setDeadline] = useState(initial.deadline ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!name.trim()) return setError("Nama target wajib diisi.");
    if (target <= 0) return setError("Nominal target harus lebih dari 0.");
    setSaving(true);
    try {
      await saveGoal({ id: initial.id, name: name.trim(), icon, target_amount: target, saved_amount: saved, account_id: accountId || null, deadline: deadline || null });
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }
  async function remove() {
    if (!initial.id || !confirmDelete("target ini")) return;
    await deleteGoal(initial.id);
    notifyChange();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={initial.id ? "Ubah Target" : "Target Baru"}
      footer={<>
        {initial.id && <button className="btn-danger" onClick={remove} aria-label="Hapus"><Trash2 size={16} /></button>}
        <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
        <button className="btn-primary flex-1" onClick={submit} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button>
      </>}>
      <div className="space-y-4">
        <Field label="Nama target"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Dana Darurat" autoFocus /></Field>
        <div><span className="label">Ikon</span><EmojiPicker value={icon} onChange={setIcon} /></div>
        <Field label="Nominal target"><MoneyInput value={target} onChange={setTarget} large /></Field>
        <Field label="Sumber progres" hint="Hubungkan ke akun tabungan agar progres mengikuti saldonya secara otomatis.">
          <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">Isi manual</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {formatRp(a.balance)}</option>)}
          </select>
        </Field>
        {!accountId && <Field label="Sudah terkumpul"><MoneyInput value={saved} onChange={setSaved} /></Field>}
        <Field label="Tenggat (opsional)"><input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}

function TopUpForm({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const [amount, setAmount] = useState(0);
  async function submit() {
    if (amount <= 0) return;
    await saveGoal({ id: goal.id, saved_amount: goal.saved_amount + amount });
    notifyChange();
    onClose();
  }
  return (
    <Modal open onClose={onClose} title={`Tambah dana · ${goal.name}`}
      footer={<><button className="btn-outline flex-1" onClick={onClose}>Batal</button><button className="btn-primary flex-1" onClick={submit}>Tambah</button></>}>
      <MoneyInput value={amount} onChange={setAmount} large autoFocus />
    </Modal>
  );
}
