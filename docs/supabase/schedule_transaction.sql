begin;
create or replace function public.calendar_replace_schedule(after_day date, lessons jsonb)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null or lessons is null or jsonb_typeof(lessons) <> 'array' then
    raise exception 'Invalid schedule request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  if exists (
    select 1 from jsonb_to_recordset(lessons) x(day date, course_id uuid)
    where after_day is null or x.day is null or x.day <= after_day
       or not exists (select 1 from public.board_items b where b.user_id=owner_id and b.id=x.course_id)
  ) then raise exception 'Invalid lesson or date'; end if;

  delete from public.todos where user_id=owner_id
    and (is_auto_scheduled or linked_board_item_id is not null)
    and (after_day is null or day > after_day);
  delete from public.daily_schedule_items where user_id=owner_id
    and (is_auto_scheduled or linked_board_item_id is not null)
    and (after_day is null or schedule_date > after_day);

  insert into public.todos(user_id,day,text,completed,position,is_auto_scheduled,linked_board_item_id)
    select owner_id,x.day,x.title,false,x.pos,true,x.course_id
    from jsonb_to_recordset(lessons) x(day date,title text,pos bigint,course_id uuid);
  insert into public.daily_schedule_items
    (user_id,period,schedule_date,start_time,end_time,title,note,position,is_auto_scheduled,linked_board_item_id)
    select owner_id,'afternoon',x.day,'13:30','17:00',x.title,x.note,x.idx+900000,true,x.course_id
    from jsonb_to_recordset(lessons) x(day date,title text,note text,idx int,course_id uuid);
end;
$$;
revoke all on function public.calendar_replace_schedule(date,jsonb) from public, anon;
grant execute on function public.calendar_replace_schedule(date,jsonb) to authenticated;
commit;
