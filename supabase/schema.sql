-- =====================================================================
--  MyMoney — Skema Database (Supabase / PostgreSQL)
--  Jalankan seluruh file ini sekali di Supabase → SQL Editor → Run.
--  Aman dijalankan ulang (pakai IF NOT EXISTS / OR REPLACE di mana bisa).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFIL PENGGUNA (1 baris per akun, dibuat otomatis saat daftar)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  full_name         text,
  avatar_url        text,
  currency          text not null default 'IDR',
  -- Widget beranda yang ditampilkan + urutannya (bisa diatur pengguna)
  dashboard_widgets jsonb not null default
    '{"order":["net_worth","accounts","budgets","chart","goals","debts","recent"],
      "hidden":[]}'::jsonb,
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. AKUN / SUMBER DANA (cash, bank, e-wallet, investasi, dst.)
-- ---------------------------------------------------------------------
create table if not exists public.accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name             text not null,
  type             text not null check (type in
                     ('cash','bank','ewallet','savings','investment','property','receivable','other')),
  initial_balance  numeric(18,2) not null default 0,
  color            text not null default '#059669',
  include_in_total boolean not null default true,
  archived         boolean not null default false,
  created_at       timestamptz not null default now()
);
create index if not exists accounts_user_idx on public.accounts(user_id);

-- ---------------------------------------------------------------------
-- 3. KATEGORI (pemasukan / pengeluaran) — bisa ditambah pengguna
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  type       text not null check (type in ('income','expense')),
  icon       text not null default '📦',
  color      text not null default '#64748b',
  created_at timestamptz not null default now()
);
create index if not exists categories_user_idx on public.categories(user_id);

-- ---------------------------------------------------------------------
-- 4. HUTANG & PIUTANG
--    kind = 'payable'    → saya berhutang ke orang lain (hutang)
--    kind = 'receivable' → orang lain berhutang ke saya (piutang)
-- ---------------------------------------------------------------------
create table if not exists public.debts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('payable','receivable')),
  person     text not null,
  amount     numeric(18,2) not null check (amount > 0),
  start_date date not null default current_date,
  due_date   date,
  note       text,
  created_at timestamptz not null default now()
);
create index if not exists debts_user_idx on public.debts(user_id);

-- ---------------------------------------------------------------------
-- 5. TRANSAKSI
--    type: income | expense | transfer
--    Transfer memakai account_id (asal) & to_account_id (tujuan).
--    debt_id terisi bila transaksi terkait hutang/piutang (pencairan /
--    pembayaran). Transaksi ini mengubah saldo, tapi TIDAK dihitung di
--    grafik pemasukan/pengeluaran & anggaran.
-- ---------------------------------------------------------------------
create table if not exists public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type          text not null check (type in ('income','expense','transfer')),
  amount        numeric(18,2) not null check (amount > 0),
  account_id    uuid not null references public.accounts(id) on delete cascade,
  to_account_id uuid references public.accounts(id) on delete cascade,
  category_id   uuid references public.categories(id) on delete set null,
  debt_id       uuid references public.debts(id) on delete cascade,
  date          date not null default current_date,
  note          text,
  created_at    timestamptz not null default now(),
  constraint transfer_valid check (
    (type = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (type <> 'transfer' and to_account_id is null)
  )
);
create index if not exists tx_user_date_idx on public.transactions(user_id, date desc);
create index if not exists tx_account_idx   on public.transactions(account_id);
create index if not exists tx_to_account_idx on public.transactions(to_account_id);
create index if not exists tx_debt_idx      on public.transactions(debt_id);

-- ---------------------------------------------------------------------
-- 6. ANGGARAN (budget per kategori pengeluaran)
-- ---------------------------------------------------------------------
create table if not exists public.budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  amount      numeric(18,2) not null check (amount > 0),
  period      text not null default 'monthly' check (period in ('weekly','monthly','yearly','custom')),
  start_date  date,   -- wajib bila period = custom
  end_date    date,   -- wajib bila period = custom
  created_at  timestamptz not null default now(),
  constraint custom_dates check (period <> 'custom' or (start_date is not null and end_date is not null and end_date >= start_date))
);
create index if not exists budgets_user_idx on public.budgets(user_id);

-- ---------------------------------------------------------------------
-- 7. TARGET TABUNGAN (fitur tambahan)
--    Jika account_id diisi, progres = saldo akun tsb.
--    Jika kosong, progres = saved_amount (diisi manual).
-- ---------------------------------------------------------------------
create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null,
  icon          text not null default '🎯',
  target_amount numeric(18,2) not null check (target_amount > 0),
  saved_amount  numeric(18,2) not null default 0,
  account_id    uuid references public.accounts(id) on delete set null,
  deadline      date,
  created_at    timestamptz not null default now()
);
create index if not exists goals_user_idx on public.goals(user_id);

-- ---------------------------------------------------------------------
-- 8. VIEW SALDO AKUN (dihitung otomatis dari transaksi)
--    security_invoker = true → RLS tabel asli tetap berlaku.
-- ---------------------------------------------------------------------
create or replace view public.account_balances
with (security_invoker = true) as
select
  a.*,
  a.initial_balance
  + coalesce((select sum(case when t.type = 'income' then t.amount else -t.amount end)
              from public.transactions t where t.account_id = a.id), 0)
  + coalesce((select sum(t.amount)
              from public.transactions t
              where t.to_account_id = a.id and t.type = 'transfer'), 0)
  as balance
from public.accounts a;

-- ---------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY — setiap pengguna hanya bisa melihat datanya
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.accounts     enable row level security;
alter table public.categories   enable row level security;
alter table public.debts        enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets      enable row level security;
alter table public.goals        enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['accounts','categories','debts','transactions','budgets','goals'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all
         using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 10. OTOMATIS saat pengguna baru mendaftar (email ATAU Google):
--     buat profil, akun "Dompet Tunai", dan kategori bawaan.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.accounts (user_id, name, type, color)
  values (new.id, 'Dompet Tunai', 'cash', '#059669');

  insert into public.categories (user_id, name, type, icon, color) values
    (new.id, 'Gaji',            'income',  '💼', '#059669'),
    (new.id, 'Bonus',           'income',  '🎁', '#10b981'),
    (new.id, 'Hasil Investasi', 'income',  '📈', '#0ea5e9'),
    (new.id, 'Pemasukan Lain',  'income',  '💰', '#14b8a6'),
    (new.id, 'Makan & Minum',   'expense', '🍜', '#f97316'),
    (new.id, 'Transportasi',    'expense', '🚗', '#3b82f6'),
    (new.id, 'Belanja',         'expense', '🛍️', '#ec4899'),
    (new.id, 'Tagihan',         'expense', '🧾', '#8b5cf6'),
    (new.id, 'Kesehatan',       'expense', '💊', '#ef4444'),
    (new.id, 'Hiburan',         'expense', '🎬', '#eab308'),
    (new.id, 'Pendidikan',      'expense', '📚', '#6366f1'),
    (new.id, 'Lainnya',         'expense', '📦', '#64748b');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
