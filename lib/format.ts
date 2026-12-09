const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** 1500000 → "Rp1.500.000" */
export function formatRp(n: number | null | undefined): string {
  return rupiah.format(Math.round(Number(n ?? 0))).replace(/\s/g, "");
}

/** 1500000 → "1,5 jt" (untuk sumbu grafik & kartu kecil) */
export function formatShort(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}${trim(abs / 1e12)} T`;
  if (abs >= 1e9) return `${sign}${trim(abs / 1e9)} M`;
  if (abs >= 1e6) return `${sign}${trim(abs / 1e6)} jt`;
  if (abs >= 1e3) return `${sign}${trim(abs / 1e3)} rb`;
  return `${sign}${abs}`;
}
function trim(v: number) {
  return v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

/** Angka → "1.500.000" untuk input */
export function formatNumberInput(n: number | string): string {
  const digits = String(n).replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("id-ID");
}
export function parseNumberInput(s: string): number {
  return Number(String(s).replace(/\D/g, "")) || 0;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Date → "2026-12-07" (zona waktu lokal, bukan UTC) */
export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
/** "2026-12-07" → Date lokal */
export function fromDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function today(): string {
  return toDateStr(new Date());
}

/** "2026-12-07" → "7 Des 2026" */
export function formatDate(s: string): string {
  const d = fromDateStr(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
/** "2026-12-07" → "Senin, 7 Desember 2026" (+ "Hari ini"/"Kemarin") */
export function formatDayHeader(s: string): string {
  const t = today();
  const y = toDateStr(new Date(Date.now() - 86400000));
  const d = fromDateStr(s);
  const base = `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
  if (s === t) return `Hari ini · ${base}`;
  if (s === y) return `Kemarin · ${base}`;
  return base;
}
export function monthLabel(d: Date, long = true): string {
  return `${(long ? MONTHS_LONG : MONTHS)[d.getMonth()]} ${d.getFullYear()}`;
}
export function shortMonth(i: number): string {
  return MONTHS[i];
}
export { MONTHS, MONTHS_LONG };

export function daysBetween(a: string, b: string): number {
  return Math.round((fromDateStr(b).getTime() - fromDateStr(a).getTime()) / 86400000);
}

export function clsx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
