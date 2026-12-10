import { formatDate, fromDateStr, monthLabel, toDateStr } from "./format";
import type { Budget, BudgetPeriod } from "./types";

export type ViewMode = "day" | "week" | "month" | "year";

export interface Range {
  start: string; // inklusif
  end: string;   // inklusif
  label: string;
}

/** Rentang tanggal untuk mode tampilan + offset (0 = sekarang, -1 = sebelumnya). */
export function getRange(mode: ViewMode, offset = 0, ref = new Date()): Range {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  if (mode === "day") {
    d.setDate(d.getDate() + offset);
    const s = toDateStr(d);
    return { start: s, end: s, label: formatDate(s) };
  }
  if (mode === "week") {
    // Minggu dimulai Senin
    const dow = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - dow + offset * 7);
    const start = toDateStr(d);
    const e = new Date(d);
    e.setDate(e.getDate() + 6);
    const end = toDateStr(e);
    return { start, end, label: `${formatDate(start)} – ${formatDate(end)}` };
  }
  if (mode === "month") {
    const s = new Date(d.getFullYear(), d.getMonth() + offset, 1);
    const e = new Date(s.getFullYear(), s.getMonth() + 1, 0);
    return { start: toDateStr(s), end: toDateStr(e), label: monthLabel(s) };
  }
  const y = d.getFullYear() + offset;
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) };
}

const PERIOD_TO_MODE: Record<Exclude<BudgetPeriod, "custom">, ViewMode> = {
  weekly: "week",
  monthly: "month",
  yearly: "year",
};

export const PERIOD_LABEL: Record<BudgetPeriod, string> = {
  weekly: "Mingguan",
  monthly: "Bulanan",
  yearly: "Tahunan",
  custom: "Kustom",
};

/** Rentang aktif sebuah anggaran. */
export function budgetRange(b: Pick<Budget, "period" | "start_date" | "end_date">, offset = 0): Range {
  if (b.period === "custom") {
    const s = b.start_date!, e = b.end_date!;
    return { start: s, end: e, label: `${formatDate(s)} – ${formatDate(e)}` };
  }
  return getRange(PERIOD_TO_MODE[b.period], offset);
}

/** Jumlah hari tersisa (termasuk hari ini) dalam rentang. */
export function daysLeft(r: Range): number {
  const t = fromDateStr(toDateStr(new Date()));
  const s = fromDateStr(r.start);
  const e = fromDateStr(r.end);
  if (t > e) return 0;
  const from = t < s ? s : t;
  return Math.round((e.getTime() - from.getTime()) / 86400000) + 1;
}

/* =====================================================================
 * Rentang tanggal bebas (v2.1): preset cepat + tanggal "dari" / "sampai"
 * ===================================================================== */

export type PresetKey =
  | "7d" | "30d" | "this_month" | "last_month"
  | "3m" | "6m" | "12m" | "this_year" | "last_year" | "custom";

export const PRESETS: { value: PresetKey; label: string }[] = [
  { value: "7d", label: "7 hari terakhir" },
  { value: "30d", label: "30 hari terakhir" },
  { value: "this_month", label: "Bulan ini" },
  { value: "last_month", label: "Bulan lalu" },
  { value: "3m", label: "3 bulan terakhir" },
  { value: "6m", label: "6 bulan terakhir" },
  { value: "12m", label: "12 bulan terakhir" },
  { value: "this_year", label: "Tahun ini" },
  { value: "last_year", label: "Tahun lalu" },
  { value: "custom", label: "Pilih tanggal sendiri…" },
];

export interface DateRange {
  preset: PresetKey;
  start: string; // YYYY-MM-DD, inklusif
  end: string;   // YYYY-MM-DD, inklusif
}

/** Hitung tanggal mulai & akhir dari sebuah preset. "3/6/12 bulan" = bulan berjalan + bulan-bulan sebelumnya. */
export function presetDates(p: Exclude<PresetKey, "custom">, ref = new Date()): { start: string; end: string } {
  const y = ref.getFullYear(), m = ref.getMonth(), d = ref.getDate();
  const day = (yy: number, mm: number, dd: number) => toDateStr(new Date(yy, mm, dd));
  switch (p) {
    case "7d": return { start: day(y, m, d - 6), end: day(y, m, d) };
    case "30d": return { start: day(y, m, d - 29), end: day(y, m, d) };
    case "this_month": return { start: day(y, m, 1), end: day(y, m + 1, 0) };
    case "last_month": return { start: day(y, m - 1, 1), end: day(y, m, 0) };
    case "3m": return { start: day(y, m - 2, 1), end: day(y, m + 1, 0) };
    case "6m": return { start: day(y, m - 5, 1), end: day(y, m + 1, 0) };
    case "12m": return { start: day(y, m - 11, 1), end: day(y, m + 1, 0) };
    case "this_year": return { start: `${y}-01-01`, end: `${y}-12-31` };
    case "last_year": return { start: `${y - 1}-01-01`, end: `${y - 1}-12-31` };
  }
}

export function makeRange(p: Exclude<PresetKey, "custom">): DateRange {
  return { preset: p, ...presetDates(p) };
}

/** "1 Des 2026 – 31 Des 2026" atau satu tanggal bila sama */
export function rangeLabel(start: string, end: string): string {
  return start === end ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`;
}

/** Label singkat untuk judul: nama preset, atau tanggalnya bila kustom */
export function rangeTitle(r: DateRange): string {
  if (r.preset === "custom") return rangeLabel(r.start, r.end);
  return PRESETS.find((x) => x.value === r.preset)?.label ?? rangeLabel(r.start, r.end);
}

/** Rentang dengan panjang sama tepat sebelum rentang ini (untuk perbandingan) */
export function previousRange(start: string, end: string): { start: string; end: string } {
  const s = fromDateStr(start), e = fromDateStr(end);
  const days = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  const pe = new Date(s); pe.setDate(pe.getDate() - 1);
  const ps = new Date(pe); ps.setDate(ps.getDate() - (days - 1));
  return { start: toDateStr(ps), end: toDateStr(pe) };
}

/** Ingat pilihan rentang di browser (per halaman) */
export function loadSavedRange(key: string, fallback: DateRange): DateRange {
  try {
    const raw = localStorage.getItem(`mymoney:range:${key}`);
    if (!raw) return fallback;
    const r = JSON.parse(raw) as DateRange;
    if (r.preset && r.preset !== "custom") return makeRange(r.preset); // preset dihitung ulang dari hari ini
    if (r.start && r.end) return r;
  } catch {}
  return fallback;
}
export function saveRange(key: string, r: DateRange) {
  try { localStorage.setItem(`mymoney:range:${key}`, JSON.stringify(r)); } catch {}
}
