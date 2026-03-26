alter table public.todos
  add column if not exists color text;

update public.todos
set color = 'blue'
where color is null;

alter table public.todos
  alter column color set default 'blue';

alter table public.todos
  alter column color set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'todos_color_check'
  ) then
    alter table public.todos
      add constraint todos_color_check
      check (color in ('red', 'orange', 'blue', 'green'));
  end if;
end
$$;
