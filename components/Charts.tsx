"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
  Area, AreaChart,
} from "recharts";
import { formatRp, formatShort } from "@/lib/format";

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  fontSize: 12,
  boxShadow: "0 8px 24px rgba(15,23,42,.08)",
};

/** Batang pemasukan vs pengeluaran per bulan */
export function IncomeExpenseChart({ data }: { data: { label: string; income: number; expense: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} barGap={4} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="#94a3b8" interval="preserveStartEnd" minTickGap={12} />
        <YAxis tickFormatter={(v) => formatShort(Number(v))} tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
        <Tooltip formatter={(v) => formatRp(Number(v))} contentStyle={tooltipStyle} cursor={{ fill: "rgba(148,163,184,.12)" }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="income" name="Pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="expense" name="Pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut komposisi per kategori */
export function CategoryDonut({
  data, height = 220,
}: {
  data: { name: string; value: number; color: string; icon?: string }[];
  height?: number;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
          <Tooltip formatter={(v) => formatRp(Number(v))} contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] text-slate-500">Total</span>
        <span className="text-sm font-bold tabular-nums">{formatShort(total)}</span>
      </div>
    </div>
  );
}

/** Area tren harian */
export function DailyTrend({ data }: { data: { label: string; income: number; expense: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" interval="preserveStartEnd" />
        <YAxis tickFormatter={(v) => formatShort(Number(v))} tickLine={false} axisLine={false} fontSize={11} stroke="#94a3b8" />
        <Tooltip formatter={(v) => formatRp(Number(v))} contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#10b981" fill="url(#gInc)" strokeWidth={2} />
        <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#f43f5e" fill="url(#gExp)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
