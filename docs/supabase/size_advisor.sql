create table if not exists public.size_advisor_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.size_advisor_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.size_advisor_categories(id) on delete cascade,
  title text not null,
  image_name text,
  raw_ocr_text text,
  preferred_size text not null,
  chart_columns jsonb not null default '[]'::jsonb,
  chart_rows jsonb not null default '[]'::jsonb,
  preferred_metrics jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists size_advisor_categories_user_idx
  on public.size_advisor_categories(user_id, updated_at desc);

create index if not exists size_advisor_profiles_user_category_idx
  on public.size_advisor_profiles(user_id, category_id, updated_at desc);

create index if not exists size_advisor_profiles_category_default_idx
  on public.size_advisor_profiles(category_id, is_default);

alter table public.size_advisor_categories enable row level security;
alter table public.size_advisor_profiles enable row level security;

drop policy if exists "size_advisor_categories_select_own" on public.size_advisor_categories;
create policy "size_advisor_categories_select_own"
  on public.size_advisor_categories for select
  using (auth.uid() = user_id);

drop policy if exists "size_advisor_categories_insert_own" on public.size_advisor_categories;
create policy "size_advisor_categories_insert_own"
  on public.size_advisor_categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "size_advisor_categories_update_own" on public.size_advisor_categories;
create policy "size_advisor_categories_update_own"
  on public.size_advisor_categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "size_advisor_categories_delete_own" on public.size_advisor_categories;
create policy "size_advisor_categories_delete_own"
  on public.size_advisor_categories for delete
  using (auth.uid() = user_id);

drop policy if exists "size_advisor_profiles_select_own" on public.size_advisor_profiles;
create policy "size_advisor_profiles_select_own"
  on public.size_advisor_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "size_advisor_profiles_insert_own" on public.size_advisor_profiles;
create policy "size_advisor_profiles_insert_own"
  on public.size_advisor_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "size_advisor_profiles_update_own" on public.size_advisor_profiles;
create policy "size_advisor_profiles_update_own"
  on public.size_advisor_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "size_advisor_profiles_delete_own" on public.size_advisor_profiles;
create policy "size_advisor_profiles_delete_own"
  on public.size_advisor_profiles for delete
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_size_advisor_categories_updated_at on public.size_advisor_categories;
create trigger trg_size_advisor_categories_updated_at
before update on public.size_advisor_categories
for each row execute function public.set_updated_at();

drop trigger if exists trg_size_advisor_profiles_updated_at on public.size_advisor_profiles;
create trigger trg_size_advisor_profiles_updated_at
before update on public.size_advisor_profiles
for each row execute function public.set_updated_at();
