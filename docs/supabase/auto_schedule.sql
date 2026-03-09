alter table public.todos
  add column if not exists is_auto_scheduled boolean not null default false;

create index if not exists todos_user_day_auto_idx
  on public.todos(user_id, day, is_auto_scheduled);

alter table public.daily_schedule_items
  add column if not exists schedule_date date;

alter table public.daily_schedule_items
  add column if not exists is_auto_scheduled boolean not null default false;

create index if not exists daily_schedule_items_user_date_auto_idx
  on public.daily_schedule_items(user_id, schedule_date, is_auto_scheduled);
