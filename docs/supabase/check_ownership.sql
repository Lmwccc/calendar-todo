select t.tablename, t.rowsecurity as rls,
  string_agg(distinct p.cmd, ',' order by p.cmd) as operations,
  bool_and(case p.cmd
    when 'INSERT' then p.with_check = '(auth.uid() = user_id)'
    when 'UPDATE' then p.qual = '(auth.uid() = user_id)' and coalesce(p.with_check,p.qual) = '(auth.uid() = user_id)'
    when 'ALL' then p.qual = '(auth.uid() = user_id)' and coalesce(p.with_check,p.qual) = '(auth.uid() = user_id)'
    else p.qual = '(auth.uid() = user_id)' end is true) as owner_only
from pg_tables t left join pg_policies p using (schemaname,tablename)
where t.schemaname='public' and t.tablename in
('ai_chats','board_columns','board_items','bookmarks','countdowns','custom_categories',
'daily_schedule_checks','daily_schedule_items','memos','prompts','todos','user_settings')
group by 1,2 order by 1;
