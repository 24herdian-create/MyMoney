"use client";

import { CalendarRange } from "lucide-react";
import { clsx } from "@/lib/format";
import { PRESETS, makeRange, type DateRange, type PresetKey } from "@/lib/periods";

/**
 * Pemilih rentang waktu (v2.1): daftar preset cepat + tanggal "Dari" & "Sampai".
 * Memilih "Pilih tanggal sendiri…" memunculkan dua kolom tanggal.
 * Mengubah salah satu tanggal otomatis menjadikan rentang "kustom".
 */
export function DateRangePicker({
  value,
  onChange,
  className,
  compact,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
  className?: string;
  /** Sembunyikan label kecil di atas kolom (untuk kartu yang sempit) */
  compact?: boolean;
}) {
  function pickPreset(p: PresetKey) {
    if (p === "custom") onChange({ ...value, preset: "custom" });
    else onChange(makeRange(p));
  }

  function setDate(which: "start" | "end", v: string) {
    if (!v) return;
    let start = which === "start" ? v : value.start;
    let end = which === "end" ? v : value.end;
    if (start > end) [start, end] = [end, start]; // tukar bila terbalik
    onChange({ preset: "custom", start, end });
  }

  return (
    <div className={clsx("flex flex-wrap items-end gap-2", className)}>
      <label className="min-w-[170px] flex-1 sm:flex-none">
        <span className={clsx("label", compact && "sr-only")}>Rentang waktu</span>
        <span className="relative block">
          <CalendarRange size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <select
            className="input pl-9"
            value={value.preset}
            onChange={(e) => pickPreset(e.target.value as PresetKey)}
          >
            {PRESETS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </span>
      </label>

      <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
        <label className="min-w-0">
          <span className={clsx("label", compact && "sr-only")}>Dari tanggal</span>
          <input
            type="date"
            className="input"
            value={value.start}
            max={value.end}
            onChange={(e) => setDate("start", e.target.value)}
          />
        </label>
        <label className="min-w-0">
          <span className={clsx("label", compact && "sr-only")}>Sampai tanggal</span>
          <input
            type="date"
            className="input"
            value={value.end}
            min={value.start}
            onChange={(e) => setDate("end", e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
