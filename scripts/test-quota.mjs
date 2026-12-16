import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const migration = await readFile(new URL("../docs/supabase/chat_quota.sql", import.meta.url), "utf8");
const consume = async () => (await db.query("select public.consume_calendar_chat() as ok")).rows[0].ok;
const login = id => db.exec(`reset role; set role authenticated; set request.jwt.claim.sub = '${id}'`);
try {
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'), ('${b}');
    create function auth.uid() returns uuid language sql stable as
      $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
  `);
  await db.exec(migration);
  await db.exec(migration);
  await db.exec("set role anon");
  await assert.rejects(consume, /permission denied/);
  await login(a);
  for (const query of ["select * from", "delete from"]) {
    await assert.rejects(db.query(query + " public.calendar_chat_usage"), /permission denied/);
  }
  const burst = await Promise.all(Array.from({length: 8}, consume));
  assert.equal(burst.filter(Boolean).length, 5);
  await login(b);
  assert.equal(await consume(), true);
  await db.exec(`reset role; update public.calendar_chat_usage set minute_start=now()-interval '2 minutes', day_count=49 where user_id='${a}'`);
  await login(a);
  assert.equal(await consume(), true);
  assert.equal(await consume(), false);
  await db.exec(`reset role; update public.calendar_chat_usage set minute_start=now()-interval '1 day', usage_day=usage_day-1 where user_id='${a}'`);
  await login(a);
  assert.equal(await consume(), true);
  console.log("PASS: grants, isolation, minute/day limits, rollover, reapplication");
  await db.exec(`
    reset role;
    grant usage on schema auth to authenticated;
    create table board_items(id uuid primary key, user_id uuid);
    create table todos(user_id uuid,day date,text text,completed boolean,position bigint,is_auto_scheduled boolean,linked_board_item_id uuid);
    create table daily_schedule_items(user_id uuid,period text,schedule_date date,start_time text,end_time text,title text,note text not null,position float8,is_auto_scheduled boolean,linked_board_item_id uuid);
    grant select,insert,update,delete on board_items,todos,daily_schedule_items to authenticated;
    insert into board_items values ('${a}','${a}'),('${b}','${b}');
    insert into todos(user_id,day,text,is_auto_scheduled) values
      ('${a}','2030-01-02','old',true),('${a}','2030-01-02','manual',false),('${b}','2030-01-02','other',true);
  `);
  await db.exec(await readFile(new URL("../docs/supabase/schedule_transaction.sql",import.meta.url),"utf8"));
  await login(a);
  const lesson = {day:"2030-01-03",title:"new",pos:1000,idx:0,course_id:a,note:"ok"};
  const replace = (data, day="2030-01-01") => db.query("select calendar_replace_schedule($1,$2)",[day, JSON.stringify(data)]);
  const titles = async () => (await db.query("select text from todos order by text")).rows.map(r=>r.text);
  await assert.rejects(replace([{...lesson,course_id:b}]), /Invalid lesson/);
  await assert.rejects(replace([{...lesson,note:null}]), /not-null/);
  assert.deepEqual(await titles(), ["manual","old","other"]);
  await replace([lesson]);
  assert.deepEqual(await titles(), ["manual","new","other"]);
  assert.equal((await db.query("select * from daily_schedule_items")).rows.length,1);
  await replace([],null);
  assert.deepEqual(await titles(), ["manual","other"]);
  assert.equal((await db.query("select * from daily_schedule_items")).rows.length,0);
  console.log("PASS: schedule replacement, rollback, ownership, manual records, clearing");
} finally {
  await db.close();
}
