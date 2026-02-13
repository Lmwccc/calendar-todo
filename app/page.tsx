"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { supabase } from "@/lib/supabaseClient";

type Todo = {
  id: string;
  user_id: string;
  day: string; // YYYY-MM-DD
  text: string;
  completed: boolean;
  inserted_at: string;
};

type Countdown = {
  id: string;
  user_id: string;
  title: string;
  target_date: string; // YYYY-MM-DD
  inserted_at: string;
};

export default function Page() {
  const [email, setEmail] = useState("");
  const [session, setSession] = useState<any>(null);

  const [monthCursor, setMonthCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodoText, setNewTodoText] = useState("");

  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState(() => format(addDays(new Date(), 7), "yyyy-MM-dd"));

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const todayCellRef = useRef<HTMLDivElement | null>(null);

  // 订阅 session
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // 登录：magic link
  async function sendMagicLink() {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // 让 Supabase 登录后回到当前站点
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) alert(error.message);
    else alert("已发送登录链接到邮箱，请在同一浏览器打开邮件里的链接。");
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  // 日历网格
  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthCursor]);

  const monthLabel = useMemo(() => format(monthCursor, "yyyy年M月"), [monthCursor]);

  const todosByDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    for (const t of todos) {
      const arr = map.get(t.day) ?? [];
      arr.push(t);
      map.set(t.day, arr);
    }
    // 每天内部按时间排序 
    for (const [k, arr] of Array.from(map.entries())) {
  arr.sort((a, b) => a.inserted_at.localeCompare(b.inserted_at));
  map.set(k, arr);
}
    return map;
  }, [todos]);

  // 拉取数据（登录后）
  useEffect(() => {
    if (!session?.user?.id) return;

    const run = async () => {
      // 拉取当月（含前后补齐的格子）范围内 todos
      const start = format(calendarDays[0], "yyyy-MM-dd");
      const end = format(calendarDays[calendarDays.length - 1], "yyyy-MM-dd");

      const { data: todoData, error: todoErr } = await supabase
        .from("todos")
        .select("*")
        .gte("day", start)
        .lte("day", end);

      if (todoErr) {
        console.error(todoErr);
        alert(todoErr.message);
      } else setTodos((todoData as Todo[]) ?? []);

      const { data: cdData, error: cdErr } = await supabase
        .from("countdowns")
        .select("*")
        .order("target_date", { ascending: true });

      if (cdErr) {
        console.error(cdErr);
        alert(cdErr.message);
      } else setCountdowns((cdData as Countdown[]) ?? []);
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, monthCursor]);

  // 进入页面自动滚到今天
  useEffect(() => {
    // 让 monthCursor 也跳到今天的月份
    setMonthCursor(new Date());
    setSelectedDay(todayKey);
  }, [todayKey]);

  useEffect(() => {
    if (!todayCellRef.current) return;
    // 稍等渲染完再滚
    setTimeout(() => {
      todayCellRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 300);
  }, [calendarDays, todayKey]);

  // CRUD: todos
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const payload = {
      day: selectedDay,
      text: newTodoText.trim(),
      completed: false,
    };
    const { data, error } = await supabase.from("todos").insert(payload).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => [...prev, data as Todo]);
    setNewTodoText("");
  }

  async function toggleTodo(t: Todo) {
    const { data, error } = await supabase
      .from("todos")
      .update({ completed: !t.completed })
      .eq("id", t.id)
      .select("*")
      .single();
    if (error) return alert(error.message);
    setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x)));
  }

  async function deleteTodo(t: Todo) {
    const { error } = await supabase.from("todos").delete().eq("id", t.id);
    if (error) return alert(error.message);
    setTodos((prev) => prev.filter((x) => x.id !== t.id));
  }

  // CRUD: countdowns
  async function addCountdown() {
    if (!newCountdownTitle.trim()) return;
    const payload = { title: newCountdownTitle.trim(), target_date: newCountdownDate };
    const { data, error } = await supabase.from("countdowns").insert(payload).select("*").single();
    if (error) return alert(error.message);
    setCountdowns((prev) => [...prev, data as Countdown].sort((a, b) => a.target_date.localeCompare(b.target_date)));
    setNewCountdownTitle("");
  }

  async function deleteCountdown(id: string) {
    const { error } = await supabase.from("countdowns").delete().eq("id", id);
    if (error) return alert(error.message);
    setCountdowns((prev) => prev.filter((x) => x.id !== id));
  }

  function daysDiff(target: string) {
    // target: YYYY-MM-DD
    const now = new Date();
    const t = new Date(target + "T00:00:00");
    const ms = t.getTime() - new Date(format(now, "yyyy-MM-dd") + "T00:00:00").getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  const weekHeader = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border p-6 space-y-4">
          <h1 className="text-xl font-semibold">日历待办 + 倒数日</h1>
          <p className="text-sm text-gray-600">输入邮箱获取登录链接（同一邮箱多设备同步）。</p>
          <input
            className="w-full border rounded-lg px-3 py-2"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="w-full rounded-lg bg-black text-white py-2" onClick={sendMagicLink}>
            发送登录链接
          </button>
          <p className="text-xs text-gray-500">已发送后，请在同一浏览器打开邮件中的链接完成登录。</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[1fr_320px] gap-6">
        {/* 左：日历 */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-x-2">
              <button
                className="px-3 py-1 rounded border"
                onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
              >
                上个月
              </button>
              <button className="px-3 py-1 rounded border" onClick={() => setMonthCursor(new Date())}>
                回到本月
              </button>
              <button
                className="px-3 py-1 rounded border"
                onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
              >
                下个月
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="font-semibold text-lg">{monthLabel}</div>
              <button className="px-3 py-1 rounded border" onClick={logout}>
                退出
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-xl overflow-hidden">
            {weekHeader.map((w) => (
              <div key={w} className="bg-white text-center text-sm font-medium py-2">
                {w}
              </div>
            ))}

            {calendarDays.map((d) => {
              const key = format(d, "yyyy-MM-dd");
              const inMonth = d.getMonth() === monthCursor.getMonth();
              const isToday = key === todayKey;
              const isSelected = key === selectedDay;

              const dayTodos = todosByDay.get(key) ?? [];
              const cellRef = isToday ? todayCellRef : undefined;

              return (
                <div
                  key={key}
                  ref={cellRef}
                  className={[
                    "bg-white min-h-[110px] p-2 border-t border-gray-100 cursor-pointer",
                    inMonth ? "" : "opacity-60",
                    isSelected ? "ring-2 ring-black" : "",
                  ].join(" ")}
                  onClick={() => setSelectedDay(key)}
                >
                  <div className="flex items-center justify-between">
                    <div className={["text-sm font-semibold", isToday ? "text-red-600" : ""].join(" ")}>
                      {format(d, "d")}
                    </div>
                    {isToday && <span className="text-xs text-red-600">今天</span>}
                  </div>

                  <div className="mt-2 space-y-1">
                    {dayTodos.slice(0, 3).map((t) => (
                      <div key={t.id} className="flex items-center gap-2 text-sm">
                        <button
                          className="w-5 h-5 rounded-full border flex items-center justify-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTodo(t);
                          }}
                          aria-label="toggle"
                          title="完成/取消"
                        >
                          {t.completed ? "✓" : ""}
                        </button>
                        <span className={t.completed ? "line-through text-gray-400" : ""}>{t.text}</span>
                      </div>
                    ))}
                    {dayTodos.length > 3 && <div className="text-xs text-gray-500">还有 {dayTodos.length - 3} 条…</div>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 选中日期的详细待办 */}
          <div className="rounded-2xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold">选中日期：{selectedDay}</div>
              <div className="text-sm text-gray-500">点击日历格子切换</div>
            </div>

            <div className="flex gap-2">
              <input
                className="flex-1 border rounded-lg px-3 py-2"
                placeholder="添加一个待办…"
                value={newTodoText}
                onChange={(e) => setNewTodoText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTodo()}
              />
              <button className="px-4 py-2 rounded-lg bg-black text-white" onClick={addTodo}>
                添加
              </button>
            </div>

            <div className="space-y-2">
              {(todosByDay.get(selectedDay) ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 border rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <button className="w-6 h-6 rounded-full border" onClick={() => toggleTodo(t)} title="完成/取消">
                      {t.completed ? "✓" : ""}
                    </button>
                    <span className={t.completed ? "line-through text-gray-400" : ""}>{t.text}</span>
                  </div>
                  <button className="text-sm text-gray-500 hover:text-black" onClick={() => deleteTodo(t)}>
                    删除
                  </button>
                </div>
              ))}
              {(todosByDay.get(selectedDay) ?? []).length === 0 && (
                <div className="text-sm text-gray-500">这一天还没有待办。</div>
              )}
            </div>
          </div>
        </section>

        {/* 右：倒数日 */}
        <aside className="space-y-4">
          <div className="rounded-2xl border p-4 space-y-3">
            <div className="font-semibold">倒数日</div>
            <input
              className="w-full border rounded-lg px-3 py-2"
              placeholder="事件标题（例如：考试 / 旅行）"
              value={newCountdownTitle}
              onChange={(e) => setNewCountdownTitle(e.target.value)}
            />
            <input
              className="w-full border rounded-lg px-3 py-2"
              type="date"
              value={newCountdownDate}
              onChange={(e) => setNewCountdownDate(e.target.value)}
            />
            <button className="w-full rounded-lg bg-black text-white py-2" onClick={addCountdown}>
              添加倒数日
            </button>
          </div>

          <div className="rounded-2xl border p-4 space-y-3">
            <div className="font-semibold">我的倒数日列表</div>
            {countdowns.length === 0 && <div className="text-sm text-gray-500">还没有倒数日。</div>}

            <div className="space-y-2">
              {countdowns.map((c) => {
                const left = daysDiff(c.target_date);
                return (
                  <div key={c.id} className="border rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">{c.title}</div>
                        <div className="text-xs text-gray-500">目标日期：{c.target_date}</div>
                        <div className="text-sm mt-1">
                          {left >= 0 ? (
                            <span>
                              还有 <b>{left}</b> 天
                            </span>
                          ) : (
                            <span>
                              已过 <b>{Math.abs(left)}</b> 天
                            </span>
                          )}
                        </div>
                      </div>
                      <button className="text-sm text-gray-500 hover:text-black" onClick={() => deleteCountdown(c.id)}>
                        删除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
