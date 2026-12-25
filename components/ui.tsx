"use client";

import { X, Loader2 } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { clsx, formatNumberInput, formatRp, parseNumberInput } from "@/lib/format";

/* ---------------- Modal (bottom-sheet di HP, dialog di PC) ---------------- */
export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={clsx(
          "relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl",
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="pb-safe flex gap-2 border-t border-slate-100 px-5 pt-3 dark:border-slate-800">{footer}</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Field & input ---------------- */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

/** Input nominal dengan pemisah ribuan otomatis (1.500.000) */
export function MoneyInput({
  value, onChange, autoFocus, large, placeholder = "0",
}: {
  value: number;
  onChange: (n: number) => void;
  autoFocus?: boolean;
  large?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <span className={clsx("pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400", large ? "text-lg" : "text-sm")}>
        Rp
      </span>
      <input
        inputMode="numeric"
        autoFocus={autoFocus}
        className={clsx("input pl-11 font-semibold tabular-nums", large && "py-3.5 text-2xl")}
        placeholder={placeholder}
        value={value ? formatNumberInput(value) : ""}
        onChange={(e) => onChange(parseNumberInput(e.target.value))}
      />
    </div>
  );
}

/* ---------------- Tombol segmen ---------------- */
export function Segmented<T extends string>({
  value, onChange, options, className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div className={clsx("scroll-thin inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            "flex-1 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition sm:px-3 sm:py-1.5 sm:text-sm",
            options.length > 4 ? "px-1 tracking-tight min-[400px]:px-2 sm:tracking-normal" : "px-2",
            value === o.value
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Progress bar ---------------- */
export function Progress({ value, color }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const auto = value >= 100 ? "#e11d48" : value >= 80 ? "#f59e0b" : "#059669";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color ?? auto }} />
    </div>
  );
}

/* ---------------- Lain-lain ---------------- */
export function Money({ value, className, sign }: { value: number; className?: string; sign?: boolean }) {
  const s = sign && value > 0 ? "+" : "";
  return <span className={clsx("tabular-nums", className)}>{s}{formatRp(value)}</span>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx("animate-spin text-slate-400", className)} size={20} />;
}

export function LoadingBlock() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
      {message}
    </div>
  );
}

export function EmptyState({ icon, title, desc, action }: { icon: string; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-3 text-4xl">{icon}</div>
      <p className="font-semibold">{title}</p>
      {desc && <p className="mt-1 max-w-xs text-sm text-slate-500">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3 sm:items-end">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function IconBadge({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl"
      style={{ width: size, height: size, background: color + "22", fontSize: size * 0.48 }}
    >
      {icon}
    </span>
  );
}

export const COLORS = [
  "#059669", "#10b981", "#14b8a6", "#0ea5e9", "#3b82f6", "#6366f1", "#8b5cf6",
  "#ec4899", "#f43f5e", "#ef4444", "#f97316", "#eab308", "#84cc16", "#64748b",
];

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS.map((c) => (
        <button
          type="button"
          key={c}
          onClick={() => onChange(c)}
          className={clsx("h-8 w-8 rounded-full ring-offset-2 transition dark:ring-offset-slate-900", value === c && "ring-2 ring-slate-900 dark:ring-white")}
          style={{ background: c }}
          aria-label={c}
        />
      ))}
    </div>
  );
}

export const EMOJIS = [
  "🍜", "☕", "🛒", "🛍️", "🚗", "⛽", "🚌", "🏠", "💡", "📱", "🧾", "💊", "🏥", "🎬", "🎮", "✈️",
  "📚", "🎓", "👶", "🐶", "🎁", "💇", "🏋️", "🙏", "💼", "💰", "📈", "🏦", "💳", "🎯", "🐷", "📦",
];

export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {EMOJIS.map((e) => (
        <button
          type="button"
          key={e}
          onClick={() => onChange(e)}
          className={clsx(
            "flex aspect-square items-center justify-center rounded-lg text-xl transition hover:bg-slate-100 dark:hover:bg-slate-800",
            value === e && "bg-brand-50 ring-2 ring-brand-500 dark:bg-brand-900/40"
          )}
        >
          {e}
        </button>
      ))}
    </div>
  );
}

/** Konfirmasi sederhana sebelum menghapus */
export function confirmDelete(what: string) {
  return window.confirm(`Hapus ${what}? Tindakan ini tidak bisa dibatalkan.`);
}
