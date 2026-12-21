-- ═════════════════════════════════════════════════════════════════════
--  ЧАСТЬ 1 · Таблицы
-- ═════════════════════════════════════════════════════════════════════

-- Как применить:
--   1. Откройте supabase.com → ваш проект → SQL Editor → New query.
--   2. Вставьте весь этот файл и нажмите Run.
--   3. Возьмите Project URL и anon key в Settings → API и положите в .env
--      (см. README.md → раздел «Supabase»).
--
-- Роли: superadmin, director, manager, dispatcher, accountant,
--        technician, resident
-- =====================================================================

-- ── 1. Профили пользователей ─────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  first_name text not null default '',
  last_name text not null default '',
  phone text default '',
  role text not null default 'resident'
    check (role in ('superadmin','director','manager','dispatcher','accountant','technician','resident')),
  complex_id text,
  apartment text,
  position text default '',
  created_at timestamptz not null default now()
);

-- ── 2. Жилые комплексы ───────────────────────────────────────────────
create table if not exists public.complexes (
  id text primary key,
  name text not null,
  address text not null,
  district text default '',
  buildings int default 1,
  apartments int default 0,
  residents int default 0,
  manager text default '',
  payment_rate int default 90,
  status text default 'active',
  cover text,
  created_at timestamptz not null default now()
);

-- ── 3. Заявки ────────────────────────────────────────────────────────
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  number text,
  resident_id uuid references public.profiles(id) on delete set null,
  resident_name text not null,
  resident_phone text default '',
  complex_id text references public.complexes(id) on delete set null,
  apartment text default '',
  address text default '',
  category text not null,
  title text not null,
  description text default '',
  priority text not null default 'medium'
    check (priority in ('low','medium','high','critical')),
  status text not null default 'new'
    check (status in ('new','accepted','assigned','inProgress','waitingMaterials','completed','closed','rejected')),
  assignee_id uuid references public.profiles(id) on delete set null,
  assignee_name text default '',
  due_at text default '',
  photos text[] default '{}',
  rating int check (rating between 1 and 5),
  rating_comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.request_comments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.request_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  user_name text not null,
  action text not null,
  created_at timestamptz not null default now()
);

-- ── 4. Показания счётчиков ───────────────────────────────────────────
create table if not exists public.meter_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  complex_id text references public.complexes(id) on delete set null,
  apartment text default '',
  period text not null,            -- '2026-11'
  cold numeric,
  hot numeric,
  power numeric,
  created_at timestamptz not null default now(),
  unique (user_id, period)
);

-- ── 5. Платежи и начисления ──────────────────────────────────────────
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  complex_id text references public.complexes(id) on delete set null,
  apartment text default '',
  resident_name text default '',
  period text not null,
  amount numeric not null,
  paid boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── 6. Объявления и уведомления ──────────────────────────────────────
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  complex_id text references public.complexes(id) on delete cascade,
  title text not null,
  text text not null,
  kind text default 'work',
  published boolean not null default false,
  author_name text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  text text default '',
  kind text default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── 7. Сообщения ─────────────────────────────────────────────────────
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  complex_id text references public.complexes(id) on delete set null,
  resident_id uuid references public.profiles(id) on delete set null,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  text text not null,
  from_staff boolean not null default false,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── 8. Обратная связь ────────────────────────────────────────────────
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  contact text default '',
  kind text default 'other',
  text text not null,
  created_at timestamptz not null default now()
);

