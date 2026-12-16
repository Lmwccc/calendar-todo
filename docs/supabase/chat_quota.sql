begin;
create table if not exists public.calendar_chat_usage (
  user_id uuid primary key references auth.users(id) on delete cascade,
  minute_start timestamptz not null,
  minute_count integer not null,
  usage_day date not null,
  day_count integer not null
);
alter table public.calendar_chat_usage enable row level security;
revoke all on public.calendar_chat_usage from public, anon, authenticated;

create or replace function public.consume_calendar_chat()
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  bucket timestamptz := date_trunc('minute', statement_timestamp());
  today date := (bucket at time zone 'Asia/Shanghai')::date;
begin
  if uid is null then return false; end if;
  insert into public.calendar_chat_usage as u
    (user_id, minute_start, minute_count, usage_day, day_count)
  values (uid, bucket, 1, today, 1)
  on conflict (user_id) do update set
    minute_start = bucket,
    minute_count = case when u.minute_start = bucket then u.minute_count + 1 else 1 end,
    usage_day = today,
    day_count = case when u.usage_day = today then u.day_count + 1 else 1 end
  where (u.minute_start < bucket or (u.minute_start = bucket and u.minute_count < 5))
    and (u.usage_day < today or (u.usage_day = today and u.day_count < 50));
  return found;
end;
$$;
revoke all on function public.consume_calendar_chat() from public, anon;
grant execute on function public.consume_calendar_chat() to authenticated;
commit;
