export type AccountType =
  | "cash"
  | "bank"
  | "ewallet"
  | "savings"
  | "investment"
  | "property"
  | "receivable"
  | "other";

export type TxType = "income" | "expense" | "transfer";
export type BudgetPeriod = "weekly" | "monthly" | "yearly" | "custom";
export type DebtKind = "payable" | "receivable";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  initial_balance: number;
  color: string;
  include_in_total: boolean;
  archived: boolean;
  created_at: string;
  balance: number; // dari view account_balances
}

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  icon: string;
  color: string;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  debt_id: string | null;
  date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
  category?: Pick<Category, "id" | "name" | "icon" | "color"> | null;
  account?: Pick<Account, "id" | "name" | "color"> | null;
  to_account?: Pick<Account, "id" | "name" | "color"> | null;
  debt?: { id: string; person: string; kind: DebtKind } | null;
}

export interface Budget {
  id: string;
  category_id: string;
  amount: number;
  period: BudgetPeriod;
  start_date: string | null;
  end_date: string | null;
  category?: Pick<Category, "id" | "name" | "icon" | "color"> | null;
}

export interface Debt {
  id: string;
  kind: DebtKind;
  person: string;
  amount: number;
  start_date: string;
  due_date: string | null;
  note: string | null;
  created_at: string;
  transactions?: Pick<Transaction, "id" | "type" | "amount" | "date" | "account_id" | "note">[];
}

export interface Goal {
  id: string;
  name: string;
  icon: string;
  target_amount: number;
  saved_amount: number;
  account_id: string | null;
  deadline: string | null;
}

export type WidgetKey =
  | "net_worth"
  | "accounts"
  | "budgets"
  | "chart"
  | "goals"
  | "debts"
  | "recent";

export interface DashboardWidgets {
  order: WidgetKey[];
  hidden: WidgetKey[];
}

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  currency: string;
  dashboard_widgets: DashboardWidgets;
}

export const ACCOUNT_TYPES: { value: AccountType; label: string; icon: string }[] = [
  { value: "cash", label: "Tunai / Kas", icon: "💵" },
  { value: "bank", label: "Rekening Bank", icon: "🏦" },
  { value: "ewallet", label: "E-Wallet", icon: "📱" },
  { value: "savings", label: "Tabungan / Deposito", icon: "🐷" },
  { value: "investment", label: "Investasi", icon: "📈" },
  { value: "property", label: "Properti & Barang", icon: "🏠" },
  { value: "receivable", label: "Dana di Pihak Lain", icon: "🤝" },
  { value: "other", label: "Lainnya", icon: "🗂️" },
];

export const WIDGETS: { key: WidgetKey; label: string; desc: string }[] = [
  { key: "net_worth", label: "Total Aset", desc: "Total aset, kekayaan bersih, arus kas bulan ini" },
  { key: "accounts", label: "Saldo per Sumber Dana", desc: "Cash, rekening bank, e-wallet, dll." },
  { key: "budgets", label: "Anggaran", desc: "Budget per kategori & progresnya" },
  { key: "chart", label: "Grafik Pemasukan & Pengeluaran", desc: "Tren & komposisi pengeluaran, rentang tanggal bisa dipilih" },
  { key: "goals", label: "Target Tabungan", desc: "Progres menuju target" },
  { key: "debts", label: "Hutang & Piutang", desc: "Sisa hutang/piutang & jatuh tempo terdekat" },
  { key: "recent", label: "10 Transaksi Terakhir", desc: "Detail transaksi terbaru" },
];

export const DEFAULT_WIDGETS: DashboardWidgets = {
  order: ["net_worth", "accounts", "budgets", "chart", "goals", "debts", "recent"],
  hidden: [],
};
