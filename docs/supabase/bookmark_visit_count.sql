alter table public.bookmarks
  add column if not exists visit_count integer not null default 0;

create index if not exists bookmarks_user_category_visit_count_idx
  on public.bookmarks(user_id, category, visit_count desc);
