"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { deleteCategory, getCategories, saveCategory } from "@/lib/api";
import { notifyChange, useData } from "@/lib/hooks";
import type { Category } from "@/lib/types";
import {
  ColorPicker, EmojiPicker, ErrorBox, Field, IconBadge, LoadingBlock, Modal, PageHeader, Segmented, confirmDelete,
} from "@/components/ui";

export default function KategoriPage() {
  const [type, setType] = useState<"expense" | "income">("expense");
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const { data, loading, error } = useData(getCategories);
  const list = (data ?? []).filter((c) => c.type === type);

  return (
    <>
      <PageHeader
        title="Kategori"
        subtitle="Kelompokkan transaksi sesuai kebiasaan Anda"
        action={<button className="btn-primary" onClick={() => setEditing({ type, icon: "📦", color: "#64748b" })}><Plus size={16} /> Kategori</button>}
      />
      <Segmented className="mb-4" value={type} onChange={setType} options={[{ value: "expense", label: "Pengeluaran" }, { value: "income", label: "Pemasukan" }]} />
      {error ? <ErrorBox message={error} /> : loading && !data ? <LoadingBlock /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((c) => (
            <button key={c.id} onClick={() => setEditing(c)} className="card flex items-center gap-2 p-3 text-left sm:gap-3 sm:p-5 transition hover:border-brand-500">
              <IconBadge icon={c.icon} color={c.color} />
              <span className="line-clamp-2 min-w-0 break-words text-sm font-semibold leading-tight">{c.name}</span>
            </button>
          ))}
        </div>
      )}
      {editing && <CategoryForm initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function CategoryForm({ initial, onClose }: { initial: Partial<Category>; onClose: () => void }) {
  const [name, setName] = useState(initial.name ?? "");
  const [type, setType] = useState<"expense" | "income">(initial.type ?? "expense");
  const [icon, setIcon] = useState(initial.icon ?? "📦");
  const [color, setColor] = useState(initial.color ?? "#64748b");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) return setError("Nama kategori wajib diisi.");
    try {
      await saveCategory({ id: initial.id, name: name.trim(), type, icon, color });
      notifyChange();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    }
  }
  async function remove() {
    if (!initial.id || !confirmDelete(`kategori "${initial.name}"? Transaksinya tetap ada tanpa kategori, dan anggaran kategori ini ikut terhapus. Lanjut`)) return;
    await deleteCategory(initial.id);
    notifyChange();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={initial.id ? "Ubah Kategori" : "Kategori Baru"}
      footer={<>
        {initial.id && <button className="btn-danger" onClick={remove} aria-label="Hapus"><Trash2 size={16} /></button>}
        <button className="btn-outline flex-1" onClick={onClose}>Batal</button>
        <button className="btn-primary flex-1" onClick={submit}>Simpan</button>
      </>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <IconBadge icon={icon} color={color} size={52} />
          <Field label="Nama"><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        </div>
        {!initial.id && <Segmented className="w-full" value={type} onChange={setType} options={[{ value: "expense", label: "Pengeluaran" }, { value: "income", label: "Pemasukan" }]} />}
        <div><span className="label">Ikon</span><EmojiPicker value={icon} onChange={setIcon} /></div>
        <div><span className="label">Warna</span><ColorPicker value={color} onChange={setColor} /></div>
        {error && <ErrorBox message={error} />}
      </div>
    </Modal>
  );
}
