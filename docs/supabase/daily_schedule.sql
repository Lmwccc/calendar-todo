-- Daily schedule definitions (persistent templates)
create table if not exists public.daily_schedule_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null check (period in ('morning', 'afternoon', 'evening')),
  schedule_date date,
  linked_board_item_id uuid references public.board_items(id) on delete set null,
  start_time text not null,
  end_time text not null,
  title text not null,
  note text,
  is_auto_scheduled boolean not null default false,
  position double precision not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.daily_schedule_items
  add column if not exists schedule_date date;

alter table public.daily_schedule_items
  add column if not exists is_auto_scheduled boolean not null default false;

alter table public.daily_schedule_items
  add column if not exists linked_board_item_id uuid references public.board_items(id) on delete set null;

create index if not exists daily_schedule_items_user_idx
  on public.daily_schedule_items(user_id);

create index if not exists daily_schedule_items_user_period_pos_idx
  on public.daily_schedule_items(user_id, period, position);

create index if not exists daily_schedule_items_user_date_period_idx
  on public.daily_schedule_items(user_id, schedule_date, period);

create index if not exists daily_schedule_items_linked_board_item_idx
  on public.daily_schedule_items(linked_board_item_id);

-- Per-day completion states (auto reset by date)
create table if not exists public.daily_schedule_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.daily_schedule_items(id) on delete cascade,
  check_date date not null,
  completed boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, item_id, check_date)
);

create index if not exists daily_schedule_checks_user_date_idx
  on public.daily_schedule_checks(user_id, check_date);

create index if not exists daily_schedule_checks_item_idx
  on public.daily_schedule_checks(item_id);

-- Enable RLS
alter table public.daily_schedule_items enable row level security;
alter table public.daily_schedule_checks enable row level security;

-- Policies for daily_schedule_items
drop policy if exists "daily_schedule_items_select_own" on public.daily_schedule_items;
create policy "daily_schedule_items_select_own"
  on public.daily_schedule_items for select
  using (auth.uid() = user_id);

drop policy if exists "daily_schedule_items_insert_own" on public.daily_schedule_items;
create policy "daily_schedule_items_insert_own"
  on public.daily_schedule_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "daily_schedule_items_update_own" on public.daily_schedule_items;
create policy "daily_schedule_items_update_own"
  on public.daily_schedule_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "daily_schedule_items_delete_own" on public.daily_schedule_items;
create policy "daily_schedule_items_delete_own"
  on public.daily_schedule_items for delete
  using (auth.uid() = user_id);

-- Policies for daily_schedule_checks
drop policy if exists "daily_schedule_checks_select_own" on public.daily_schedule_checks;
create policy "daily_schedule_checks_select_own"
  on public.daily_schedule_checks for select
  using (auth.uid() = user_id);

drop policy if exists "daily_schedule_checks_insert_own" on public.daily_schedule_checks;
create policy "daily_schedule_checks_insert_own"
  on public.daily_schedule_checks for insert
  with check (auth.uid() = user_id);

drop policy if exists "daily_schedule_checks_update_own" on public.daily_schedule_checks;
create policy "daily_schedule_checks_update_own"
  on public.daily_schedule_checks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "daily_schedule_checks_delete_own" on public.daily_schedule_checks;
create policy "daily_schedule_checks_delete_own"
  on public.daily_schedule_checks for delete
  using (auth.uid() = user_id);

-- Optional: update timestamps on row changes for items
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_daily_schedule_items_updated_at on public.daily_schedule_items;
create trigger trg_daily_schedule_items_updated_at
before update on public.daily_schedule_items
for each row execute function public.set_updated_at();
