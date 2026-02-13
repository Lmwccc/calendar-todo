"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  isSameMonth,
  isSameDay,
} from "date-fns";
import { supabase } from "@/lib/supabaseClient";

// --- 类型定义 ---
type Todo = {
  id: string;
  user_id: string;
  day: string;
  text: string;
  completed: boolean;
  inserted_at: string;
};

type Countdown = {
  id: string;
  user_id: string;
  title: string;
  target_date: string;
  inserted_at: string;
};

// --- 节日数据配置 ---
const HOLIDAYS: Record<string, string> = {
  // === 公历固定节日 ===
  "01-01": "元旦",
  "02-14": "情人节",
  "03-08": "妇女节",
  "03-12": "植树节",
  "04-01": "愚人节",
  "05-01": "劳动节",
  "05-04": "青年节",
  "06-01": "儿童节",
  "07-01": "建党节",
  "08-01": "建军节",
  "09-10": "教师节",
  "10-01": "国庆节",
  "12-25": "圣诞节",

  // === 农历节日 (预设 2025-2027) ===
  "2025-01-28": "除夕", "2025-01-29": "春节", "2025-02-12": "元宵", "2025-04-04": "清明", "2025-05-31": "端午", "2025-10-06": "中秋",
  "2026-02-16": "除夕", "2026-02-17": "春节", "2026-03-03": "元宵", "2026-04-05": "清明", "2026-06-19": "端午", "2026-09-25": "中秋",
  "2027-02-05": "除夕", "2027-02-06": "春节", "2027-02-20": "元宵", "2027-04-05": "清明", "2027-06-09": "端午", "2027-09-15": "中秋",
};

export default function Page() {
  // --- 状态管理 ---
  const [session, setSession] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [monthCursor, setMonthCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => format(new Date(), "yyyy-MM-dd"));

  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodoText, setNewTodoText] = useState("");

  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState(() =>
    format(addDays(new Date(), 7), "yyyy-MM-dd")
  );

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => format(today, "yyyy-MM-dd"), [today]);
  const todayCellRef = useRef<HTMLDivElement | null>(null);

  // --- Auth 监听 ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- Auth 操作 ---
  async function handleAuth() {
    setLoading(true);
    if (authMode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert(error.message);
      else alert("注册成功！请直接登录（如果已开启自动确认）或检查邮箱。");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert(error.message);
    }
    setLoading(false);
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  // --- 日历核心逻辑 ---
  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 }); // 周日开始
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthCursor]);

  const monthLabel = useMemo(() => format(monthCursor, "yyyy年 M月"), [monthCursor]);

  const todosByDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    for (const t of todos) {
      const arr = map.get(t.day) ?? [];
      arr.push(t);
      map.set(t.day, arr);
    }
    for (const [k, arr] of Array.from(map.entries())) {
      arr.sort((a, b) => a.inserted_at.localeCompare(b.inserted_at));
      map.set(k, arr);
    }
    return map;
  }, [todos]);

  // --- 数据拉取 ---
  useEffect(() => {
    if (!session?.user?.id) return;
    const run = async () => {
      const start = format(calendarDays[0], "yyyy-MM-dd");
      const end = format(calendarDays[calendarDays.length - 1], "yyyy-MM-dd");

      const { data: todoData } = await supabase
        .from("todos")
        .select("*")
        .gte("day", start)
        .lte("day", end);
      if (todoData) setTodos(todoData as Todo[]);

      const { data: cdData } = await supabase
        .from("countdowns")
        .select("*")
        .order("target_date", { ascending: true });
      if (cdData) setCountdowns(cdData as Countdown[]);
    };
    run();
  }, [session?.user?.id, monthCursor, calendarDays]);

  // --- 自动滚动到今天 ---
  useEffect(() => {
    if (isSameMonth(monthCursor, today)) {
        setTimeout(() => {
            todayCellRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 300);
    }
  }, [monthCursor, today]);


  // --- CRUD 操作 ---
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const { data, error } = await supabase
      .from("todos")
      .insert({ day: selectedDay, text: newTodoText.trim(), completed: false })
      .select("*")
      .single();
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
    if (!error) setTodos((prev) => prev.filter((x) => x.id !== t.id));
  }

  async function addCountdown() {
    if (!newCountdownTitle.trim()) return;
    const { data, error } = await supabase
      .from("countdowns")
      .insert({ title: newCountdownTitle.trim(), target_date: newCountdownDate })
      .select("*")
      .single();
    if (error) return alert(error.message);
    setCountdowns((prev) =>
      [...prev, data as Countdown].sort((a, b) => a.target_date.localeCompare(b.target_date))
    );
    setNewCountdownTitle("");
  }

  async function deleteCountdown(id: string) {
    const { error } = await supabase.from("countdowns").delete().eq("id", id);
    if (!error) setCountdowns((prev) => prev.filter((x) => x.id !== id));
  }

  function getDaysDiff(target: string) {
    const now = new Date();
    const t = new Date(target + "T00:00:00");
    const ms = t.getTime() - new Date(format(now, "yyyy-MM-dd") + "T00:00:00").getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  function getHolidayLabel(d: Date) {
    const keyShort = format(d, "MM-dd");
    const keyLong = format(d, "yyyy-MM-dd");
    return HOLIDAYS[keyLong] || HOLIDAYS[keyShort] || null;
  }

  // --- 登录页面 ---
  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="w-full max-w-md bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
              {authMode === "login" ? "欢迎回来" : "创建账号"}
            </h1>
            <p className="text-sm text-gray-500">
              {authMode === "login" ? "登录你的个人日历" : "注册一个新的私人空间"}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">邮箱</label>
              <input
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1 ml-1">密码</label>
              <input
                type="password"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="******"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 transition-colors shadow-lg shadow-indigo-200 disabled:opacity-50"
              onClick={handleAuth}
            >
              {loading ? "处理中..." : authMode === "login" ? "登录" : "注册"}
            </button>
          </div>

          <div className="text-center">
            <button
              className="text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
              onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
            >
              {authMode === "login" ? "没有账号？点此注册" : "已有账号？点此登录"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // --- 主页面 ---
  const weekHeader = ["日", "一", "二", "三", "四", "五", "六"];

  return (
    <main className="min-h-screen p-4 md:p-8 bg-[#F3F4F6] text-gray-800 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8">
        
        {/* 左侧区域：日历 */}
        <div className="space-y-6">
          {/* Header */}
          <header className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm border border-gray-200">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-bold text-gray-800 tracking-tight">{monthLabel}</h2>
              <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
                <button
                  onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
                  className="px-3 py-1 rounded-md text-sm hover:bg-white hover:shadow-sm transition-all text-gray-600"
                >
                  &lt;
                </button>
                <button
                  onClick={() => setMonthCursor(new Date())}
                  className="px-3 py-1 rounded-md text-sm hover:bg-white hover:shadow-sm transition-all text-gray-600"
                >
                  今天
                </button>
                <button
                  onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
                  className="px-3 py-1 rounded-md text-sm hover:bg-white hover:shadow-sm transition-all text-gray-600"
                >
                  &gt;
                </button>
              </div>
            </div>
            <button
              onClick={logout}
              className="px-4 py-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              退出
            </button>
          </header>

          {/* Calendar Grid */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Week Header */}
            <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/50">
              {weekHeader.map((w, i) => (
                <div key={w} className={`text-center py-3 text-sm font-semibold border-r border-gray-200 last:border-r-0 ${i===0 || i===6 ? "text-orange-500" : "text-gray-400"}`}>
                  {w}
                </div>
              ))}
            </div>

            {/* Days - 重点修改：加深边框颜色 (gray-200) 并确保非本月日期也显示格子框架 */}
            <div className="grid grid-cols-7 border-l border-t border-gray-200">
              {calendarDays.map((d) => {
                const key = format(d, "yyyy-MM-dd");
                const isCurrentMonth = isSameMonth(d, monthCursor);
                
                // === 修改点 ===
                // 即使不是本月日期，也渲染一个带边框的灰色格子，保持网格完整
                if (!isCurrentMonth) {
                    return <div key={key} className="min-h-[120px] bg-gray-50/50 border-r border-b border-gray-200" />;
                }
                
                const isToday = isSameDay(d, today);
                const isSelected = key === selectedDay;
                const holiday = getHolidayLabel(d);
                const dayTodos = todosByDay.get(key) ?? [];

                return (
                  <div
                    key={key}
                    ref={isToday ? todayCellRef : null}
                    onClick={() => setSelectedDay(key)}
                    className={`
                      min-h-[120px] p-2 border-r border-b border-gray-200 transition-all cursor-pointer group relative flex flex-col
                      ${isToday ? "bg-white" : "bg-white hover:bg-indigo-50/30"}
                      ${isSelected ? "bg-indigo-50/50 ring-2 ring-indigo-500 ring-inset z-10" : ""}
                    `}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className={`text-sm font-semibold rounded-full w-7 h-7 flex items-center justify-center ${isToday ? "bg-red-500 text-white shadow-md" : "text-gray-700"}`}>
                        {format(d, "d")}
                      </span>
                      {holiday && (
                        <span className="text-[10px] font-medium text-red-500 bg-red-50 px-1.5 py-0.5 rounded whitespace-nowrap">
                          {holiday}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 flex-1">
                      {dayTodos.map((t) => (
                        <div key={t.id} className="flex items-start gap-1.5 overflow-hidden">
                          <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${t.completed ? "bg-gray-300" : "bg-indigo-500"}`} />
                          <span className={`text-sm leading-tight break-all ${t.completed ? "text-gray-300 line-through" : "text-gray-700 font-medium"}`}>
                            {t.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Day Input */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
             <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2">
                    <span className="text-indigo-500">📅</span>
                    {format(new Date(selectedDay), "M月d日")} 待办
                    <span className="text-sm font-normal text-gray-400 ml-2">({(todosByDay.get(selectedDay) || []).filter(t => !t.completed).length} 待完成)</span>
                </h3>
             </div>
             
             <div className="flex gap-3 mb-6">
                <input 
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="添加新待办..."
                    value={newTodoText}
                    onChange={e => setNewTodoText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addTodo()}
                />
                <button onClick={addTodo} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 rounded-xl font-medium transition-colors shadow-lg shadow-indigo-200">
                    添加
                </button>
             </div>

             <div className="space-y-2">
                {(todosByDay.get(selectedDay) || []).map(t => (
                    <div key={t.id} className="group flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl border border-transparent hover:border-gray-200 transition-all">
                        <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleTodo(t)}>
                             <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${t.completed ? "bg-indigo-500 border-indigo-500" : "border-gray-300 hover:border-indigo-500"}`}>
                                {t.completed && <span className="text-white text-xs">✓</span>}
                             </div>
                             <span className={t.completed ? "text-gray-400 line-through" : "text-gray-700"}>{t.text}</span>
                        </div>
                        <button onClick={() => deleteTodo(t)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all text-sm px-2">
                            删除
                        </button>
                    </div>
                ))}
                {(todosByDay.get(selectedDay) || []).length === 0 && (
                    <div className="text-center py-8 text-gray-400 text-sm">今天很清闲，没有待办事项 ~</div>
                )}
             </div>
          </div>
        </div>

        {/* 右侧区域：倒数日 */}
        <aside className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 sticky top-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <span className="text-orange-500">⏳</span> 倒数日
                </h3>
                
                <div className="space-y-3 mb-6">
                    <input 
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        placeholder="事件名称 (如: 考公)"
                        value={newCountdownTitle}
                        onChange={e => setNewCountdownTitle(e.target.value)}
                    />
                    <input 
                        type="date"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        value={newCountdownDate}
                        onChange={e => setNewCountdownDate(e.target.value)}
                    />
                    <button onClick={addCountdown} className="w-full bg-gray-800 hover:bg-black text-white py-2.5 rounded-xl font-medium transition-all">
                        添加倒数日
                    </button>
                </div>

                <div className="space-y-3">
                    {countdowns.map(c => {
                        const days = getDaysDiff(c.target_date);
                        const isPast = days < 0;
                        return (
                            <div key={c.id} className="relative group bg-gradient-to-br from-gray-50 to-white border border-gray-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-all">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="font-medium text-gray-800">{c.title}</div>
                                        <div className="text-xs text-gray-400 mt-1">{c.target_date}</div>
                                    </div>
                                    <div className={`text-2xl font-bold ${isPast ? "text-gray-400" : "text-orange-500"}`}>
                                        {Math.abs(days)}
                                        <span className="text-xs font-normal ml-1 text-gray-400">{isPast ? "天前" : "天"}</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => deleteCountdown(c.id)}
                                    className="absolute top-2 right-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    ×
                                </button>
                            </div>
                        )
                    })}
                     {countdowns.length === 0 && (
                        <div className="text-center py-4 text-gray-400 text-sm">还没有倒数日，加一个吧！</div>
                    )}
                </div>
            </div>
        </aside>

      </div>
    </main>
  );
}
