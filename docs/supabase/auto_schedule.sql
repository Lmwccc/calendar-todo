alter table public.todos
  add column if not exists is_auto_scheduled boolean not null default false;

alter table public.todos
  add column if not exists linked_board_item_id uuid references public.board_items(id) on delete set null;

create index if not exists todos_user_day_auto_idx
  on public.todos(user_id, day, is_auto_scheduled);

create index if not exists todos_linked_board_item_idx
  on public.todos(linked_board_item_id);

alter table public.daily_schedule_items
  add column if not exists schedule_date date;

alter table public.daily_schedule_items
  add column if not exists is_auto_scheduled boolean not null default false;

alter table public.daily_schedule_items
  add column if not exists linked_board_item_id uuid references public.board_items(id) on delete set null;

create index if not exists daily_schedule_items_user_date_auto_idx
  on public.daily_schedule_items(user_id, schedule_date, is_auto_scheduled);

create index if not exists daily_schedule_items_linked_board_item_idx
  on public.daily_schedule_items(linked_board_item_id);
