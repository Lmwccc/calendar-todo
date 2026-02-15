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
  getDate,
  differenceInDays,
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

type Memo = {
  id: string;
  user_id: string;
  content: string;
  inserted_at: string;
};

// --- 名人名言数据 ---
const QUOTES = [
  "种一棵树最好的时间是十年前，其次是现在。",
  "不积跬步，无以至千里。",
  "你所做的事情，也许暂时看不到成果，但不要灰心或焦虑，你不是没有成长，而是在扎根。",
  "星光不问赶路人，时光不负有心人。",
  "每一天都是新的开始。",
  "自律给我自由。",
  "坚持不是因为看到了希望，而是因为坚持了才有希望。",
  "将来的你，一定会感谢现在拼命的自己。",
  "业精于勤，荒于嬉；行成于思，毁于随。",
  "既然选择了远方，便只顾风雨兼程。",
];

// --- 节日数据配置 ---
const HOLIDAYS: Record<string, string> = {
  "01-01": "元旦", "02-14": "情人节", "03-08": "妇女节", "03-12": "植树节",
  "04-01": "愚人节", "05-01": "劳动节", "05-04": "青年节", "06-01": "儿童节",
  "07-01": "建党节", "08-01": "建军节", "09-10": "教师节", "10-01": "国庆节",
  "12-25": "圣诞节",
  "2025-01-28": "除夕", "2025-01-29": "春节", "2025-02-12": "元宵", "2025-04-04": "清明", "2025-05-31": "端午", "2025-10-06": "中秋",
  "2026-02-16": "除夕", "2026-02-17": "春节", "2026-03-03": "元宵", "2026-04-05": "清明", "2026-06-19": "端午", "2026-09-25": "中秋",
  "2027-02-05": "除夕", "2027-02-06": "春节", "2027-02-20": "元宵", "2027-04-05": "清明", "2027-06-09": "端午", "2027-09-15": "中秋",
};

export default function Page() {
  // --- Auth State ---
  const [session, setSession] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // --- Calendar State ---
  // 关键修改：初始化时不直接计算 Date，防止 SSR 造成时间冻结
  const [today, setToday] = useState<Date | null>(null);
  const [monthCursor, setMonthCursor] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState("");

  const todayCellRef = useRef<HTMLDivElement | null>(null);

  // --- Data State ---
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodoText, setNewTodoText] = useState("");

  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState("");

  const [memos, setMemos] = useState<Memo[]>([]);
  const [newMemoContent, setNewMemoContent] = useState("");

  // --- 关键修改：在组件加载后，获取浏览器真实时间 ---
  useEffect(() => {
    // 1. 获取当前时间
    const now = new Date();
    setToday(now);
    setMonthCursor(now);
    setSelectedDay(format(now, "yyyy-MM-dd"));
    setNewCountdownDate(format(addDays(now, 30), "yyyy-MM-dd"));

    // 2. 每天凌晨自动刷新 (可选，防止长时间挂机日期不更新)
    const timer = setInterval(() => {
        setToday(new Date());
    }, 60000 * 60); // 每小时检查一次即可

    return () => clearInterval(timer);
  }, []);

  // --- Utility ---
  const dailyQuote = useMemo(() => {
    if (!today) return QUOTES[0];
    const dayIndex = getDate(today) + today.getMonth() * 30; 
    return QUOTES[dayIndex % QUOTES.length];
  }, [today]);

  // --- Auth Effect ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- Data Fetching ---
  useEffect(() => {
    if (!session?.user?.id || !monthCursor) return;
    
    // 重新计算日历范围
    const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const start = format(startObj, "yyyy-MM-dd");
    const end = format(endObj, "yyyy-MM-dd");

    const run = async () => {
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

      const { data: memoData } = await supabase
        .from("memos")
        .select("*")
        .order("inserted_at", { ascending: false });
      if (memoData) setMemos(memoData as Memo[]);
    };
    run();
  }, [session?.user?.id, monthCursor]);

  // --- Calendar Logic ---
  const calendarDays = useMemo(() => {
    if (!monthCursor) return [];
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthCursor]);

  const monthLabel = useMemo(() => {
      return monthCursor ? format(monthCursor, "yyyy年 M月") : "...";
  }, [monthCursor]);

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

  // --- Auth Handler ---
  async function handleAuth() {
    setLoading(true);
    if (authMode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert(error.message);
      else alert("注册成功！请直接登录。");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert(error.message);
    }
    setLoading(false);
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  // --- CRUD ---
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const { data, error } = await supabase.from("todos").insert({ day: selectedDay, text: newTodoText.trim(), completed: false }).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => [...prev, data as Todo]);
    setNewTodoText("");
  }
  async function toggleTodo(t: Todo) {
    const { data, error } = await supabase.from("todos").update({ completed: !t.completed }).eq("id", t.id).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x)));
  }
  async function deleteTodo(t: Todo) {
    const { error } = await supabase.from("todos").delete().eq("id", t.id);
    if (!error) setTodos((prev) => prev.filter((x) => x.id !== t.id));
  }
  async function addCountdown() {
    if (!newCountdownTitle.trim()) return;
    const { data, error } = await supabase.from("countdowns").insert({ title: newCountdownTitle.trim(), target_date: newCountdownDate }).select("*").single();
    if (error) return alert(error.message);
    setCountdowns((prev) => [...prev, data as Countdown].sort((a, b) => a.target_date.localeCompare(b.target_date)));
    setNewCountdownTitle("");
  }
  async function deleteCountdown(id: string) {
    const { error } = await supabase.from("countdowns").delete().eq("id", id);
    if (!error) setCountdowns((prev) => prev.filter((x) => x.id !== id));
  }
  async function addMemo() {
    if (!newMemoContent.trim()) return;
    const { data, error } = await supabase.from("memos").insert({ content: newMemoContent.trim() }).select("*").single();
    if (error) return alert(error.message);
    setMemos((prev) => [data as Memo, ...prev]);
    setNewMemoContent("");
  }
  async function deleteMemo(id: string) {
    const { error } = await supabase.from("memos").delete().eq("id", id);
    if (!error) setMemos((prev) => prev.filter((x) => x.id !== id));
  }

  function getDaysDiff(target: string) {
    if (!today) return 0;
    const t = new Date(target + "T00:00:00");
    // 使用 today 状态，而不是 new Date()，确保一致性
    const ms = t.getTime() - new Date(format(today, "yyyy-MM-dd") + "T00:00:00").getTime();
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }
  function getHolidayLabel(d: Date) {
    const keyShort = format(d, "MM-dd");
    const keyLong = format(d, "yyyy-MM-dd");
    return HOLIDAYS[keyLong] || HOLIDAYS[keyShort] || null;
  }

  // --- Loading State (防止闪烁) ---
  if (!today || !monthCursor) {
      return <div className="min-h-screen flex items-center justify-center bg-[#F0F3FA]"><div className="text-slate-400">Loading calendar...</div></div>;
  }

  // --- Login Page ---
  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#E0EAFC] to-[#CFDEF3]">
        <div className="w-full max-w-md bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Welcome Back</h1>
            <p className="text-sm text-gray-500">登录开启你的高效一天</p>
          </div>
          <div className="space-y-4">
            <input className="w-full bg-white/50 border border-gray-200/50 rounded-2xl px-5 py-3 outline-none focus:ring-2 focus:ring-blue-400 transition-all placeholder-gray-400" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" className="w-full bg-white/50 border border-gray-200/50 rounded-2xl px-5 py-3 outline-none focus:ring-2 focus:ring-blue-400 transition-all placeholder-gray-400" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button disabled={loading} className="w-full rounded-2xl bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-3.5 transition-all shadow-lg shadow-blue-500/30 active:scale-95" onClick={handleAuth}>{loading ? "处理中..." : authMode === "login" ? "立即登录" : "注册账号"}</button>
          </div>
          <div className="text-center">
            <button className="text-sm text-blue-600 font-medium hover:text-blue-800" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "没有账号？去注册" : "已有账号？去登录"}</button>
          </div>
        </div>
      </main>
    );
  }

  // --- Main Page ---
  const weekHeader = ["日", "一", "二", "三", "四", "五", "六"];

  return (
    <main className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-[#F4F7FE] via-[#F0F3FA] to-[#E6EEFA] text-slate-800 font-sans">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 md:gap-8">
        
        {/* === 左侧区域：日历主体 === */}
        <div className="space-y-6 flex flex-col">
          
          {/* 日历卡片 */}
          <div className="bg-white/60 backdrop-blur-xl rounded-[2rem] shadow-xl border border-white/60 p-6 md:p-8 flex-1 flex flex-col">
            {/* Header */}
          <header className="flex items-center justify-between mb-8 relative">
            
            {/* 1. 左侧：月份切换器 */}
            <div className="flex items-center gap-4 bg-white/50 px-2 py-1 rounded-2xl border border-white/50 shadow-sm z-10">
              <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white transition-all text-slate-500 hover:text-blue-600">‹</button>
              <h2 className="text-xl font-bold text-slate-700 tracking-tight min-w-[100px] text-center">{monthLabel}</h2>
              <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white transition-all text-slate-500 hover:text-blue-600">›</button>
            </div>

            {/* 2. 中间：当前日期 (新增部分) */}
            {/* 使用 absolute 绝对定位确保它永远处于正中间，不受左右按钮宽度影响 */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:flex flex-col items-center">
                <div className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                    {today ? format(today, "M月d日") : "..."}
                </div>
                {/* 加上星期几会更实用，或者只显示 TODAY */}
                <div className="text-[10px] font-bold text-blue-400 tracking-[0.2em] uppercase mt-0.5">
                    TODAY
                </div>
            </div>

            {/* 3. 右侧：功能按钮 */}
            <div className="flex gap-3 z-10">
               <button onClick={() => { const n = new Date(); setMonthCursor(n); setSelectedDay(format(n, "yyyy-MM-dd")); }} className="px-4 py-2 rounded-xl bg-white/50 border border-white/50 text-sm font-medium text-slate-600 hover:bg-white hover:shadow-sm transition-all">回到今天</button>
               <button onClick={logout} className="px-4 py-2 rounded-xl bg-red-50/50 border border-red-100 text-sm font-medium text-red-500 hover:bg-red-100 transition-all">退出</button>
            </div>
          </header>

            {/* Week Header */}
            <div className="grid grid-cols-7 mb-4">
              {weekHeader.map((w, i) => (
                <div key={w} className={`text-center text-xs font-bold tracking-wider uppercase ${i===0 || i===6 ? "text-orange-400" : "text-slate-400"}`}>{w}</div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-2 md:gap-4 flex-1">
              {calendarDays.map((d) => {
                const key = format(d, "yyyy-MM-dd");
                const isCurrentMonth = isSameMonth(d, monthCursor);
                
                if (!isCurrentMonth) return <div key={key} className="min-h-[60px] md:min-h-[100px]" />;
                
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
                      relative rounded-2xl p-2 md:p-3 transition-all duration-300 cursor-pointer group flex flex-col justify-between border
                      ${isSelected 
                        ? "bg-white border-blue-200 shadow-lg shadow-blue-100 scale-[1.02] z-10 ring-2 ring-blue-400/20" 
                        : "bg-white/30 border-transparent hover:bg-white/80 hover:shadow-md hover:scale-[1.02]"}
                      min-h-[80px] md:min-h-[110px]
                    `}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full transition-colors ${isToday ? "bg-blue-500 text-white shadow-md shadow-blue-500/30" : "text-slate-600 group-hover:bg-slate-100"}`}>
                        {format(d, "d")}
                      </span>
                      {holiday && <span className="text-[10px] font-bold text-red-400 bg-red-50/80 px-1.5 py-0.5 rounded-md">{holiday}</span>}
                    </div>

                    <div className="hidden md:flex flex-col gap-1 mt-1">
                      {dayTodos.map((t) => (
                        <div key={t.id} className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-lg bg-white/60">
                           <div className={`w-1.5 h-1.5 rounded-full ${t.completed ? "bg-slate-300" : "bg-blue-500"}`} />
                           <span className={`text-xs font-medium truncate ${t.completed ? "text-slate-300 line-through" : "text-slate-600"}`}>{t.text}</span>
                        </div>
                      ))}
                    </div>

                    <div className="md:hidden flex gap-1 justify-center mt-2">
                         {dayTodos.slice(0, 3).map(t => <div key={t.id} className={`w-1.5 h-1.5 rounded-full ${t.completed ? "bg-slate-300" : "bg-blue-500"}`} />)}
                         {dayTodos.length > 3 && <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 底部详情栏 */}
          <div className="bg-white/70 backdrop-blur-xl rounded-[2rem] p-6 md:p-8 shadow-lg border border-white/60">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                 <div className="flex items-center gap-3">
                     <div className="bg-blue-100 text-blue-600 p-3 rounded-2xl">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                     </div>
                     <div>
                        <h3 className="font-bold text-xl text-slate-800 flex items-center gap-2">
                           {format(new Date(selectedDay), "M月d日")} 待办
                           <span className="text-sm font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">{format(new Date(selectedDay), "EEEE")}</span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">{(todosByDay.get(selectedDay) || []).filter(t => !t.completed).length} items remaining</p>
                     </div>
                 </div>
                 
                 <div className="flex gap-2">
                    <input className="flex-1 min-w-[200px] bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-400/50 transition-all text-sm shadow-sm" placeholder="添加新计划..." value={newTodoText} onChange={e => setNewTodoText(e.target.value)} onKeyDown={e => e.key === "Enter" && addTodo()} />
                    <button onClick={addTodo} className="bg-slate-800 hover:bg-black text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg shadow-slate-200 active:scale-95">添加</button>
                 </div>
             </div>

             <div className="space-y-3">
                {(todosByDay.get(selectedDay) || []).map(t => (
                    <div key={t.id} className="group flex items-center justify-between p-3 bg-white rounded-2xl border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all duration-300">
                        <div className="flex items-center gap-4 cursor-pointer flex-1" onClick={() => toggleTodo(t)}>
                             <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${t.completed ? "bg-slate-200 border-slate-200" : "border-blue-400 hover:bg-blue-50"}`}>
                                {t.completed && <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                             </div>
                             <span className={`text-base font-medium transition-colors ${t.completed ? "text-slate-300 line-through decoration-2" : "text-slate-700"}`}>{t.text}</span>
                        </div>
                        <button onClick={() => deleteTodo(t)} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-300 hover:bg-red-50 hover:text-red-500 transition-all opacity-100 md:opacity-0 group-hover:opacity-100">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                    </div>
                ))}
                {(todosByDay.get(selectedDay) || []).length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-300">
                        <div className="text-4xl mb-2">☕️</div>
                        <p className="text-sm font-medium">Enjoy your free time!</p>
                    </div>
                )}
             </div>
          </div>
        </div>

        {/* === 右侧区域：功能面板 === */}
        <aside className="space-y-6 flex flex-col">
            
            {/* 1. 每日一句 (深色夜空卡片) */}
            <div className="bg-[#1E293B] rounded-[2rem] p-8 shadow-xl text-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl -ml-10 -mb-10"></div>
                
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4 text-blue-300 text-xs font-bold tracking-widest uppercase">
                        <span>💡 Daily Inspiration</span>
                    </div>
                    <blockquote className="font-serif text-lg leading-relaxed text-slate-100">
                        “{dailyQuote}”
                    </blockquote>
                    <div className="mt-4 flex justify-end">
                         <span className="text-4xl opacity-80 group-hover:scale-110 transition-transform duration-500">🧑‍🚀</span>
                    </div>
                </div>
            </div>

            {/* 2. 倒数日 (仿圆环进度条风格) */}
            <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-6 shadow-lg border border-white/60">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-lg text-slate-700 flex items-center gap-2">⏳ 倒数日</h3>
                    <div className="flex gap-2">
                        <input className="w-24 bg-slate-50 border-none rounded-lg px-2 py-1 text-xs outline-none" placeholder="Title" value={newCountdownTitle} onChange={e => setNewCountdownTitle(e.target.value)} />
                        <input type="date" className="w-6 bg-slate-50 rounded-lg text-xs outline-none" value={newCountdownDate} onChange={e => setNewCountdownDate(e.target.value)} />
                        <button onClick={addCountdown} className="w-6 h-6 bg-blue-500 text-white rounded-lg flex items-center justify-center text-xs font-bold hover:bg-blue-600">+</button>
                    </div>
                </div>

                <div className="space-y-4">
                    {countdowns.map(c => {
                        const days = getDaysDiff(c.target_date);
                        const isPast = days < 0;
                        const daysAbs = Math.abs(days);
                        const progress = Math.min(100, Math.max(5, (daysAbs / 365) * 100)); 
                        
                        return (
                            <div key={c.id} className="group relative bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition-all">
                                <div className="flex justify-between items-end mb-2">
                                    <div>
                                        <div className="font-bold text-slate-700 text-base">{c.title}</div>
                                        <div className="text-xs text-slate-400 font-medium">{c.target_date}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className={`text-2xl font-black ${isPast ? "text-slate-400" : "text-blue-500"}`}>
                                            {daysAbs}<span className="text-xs font-bold text-slate-400 ml-1">{isPast ? "DAYS AGO" : "DAYS LEFT"}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${isPast ? "bg-slate-300" : "bg-gradient-to-r from-blue-400 to-purple-400"}`} style={{width: `${100 - progress}%`}}></div>
                                </div>
                                <button onClick={() => deleteCountdown(c.id)} className="absolute top-2 right-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                        )
                    })}
                    {countdowns.length === 0 && <div className="text-center py-4 text-slate-300 text-xs font-medium">Nothing to look forward to? Add one!</div>}
                </div>
            </div>

            {/* 3. 备忘录 (深蓝便签风格) */}
            <div className="bg-[#2c3e50] rounded-[2rem] p-6 shadow-xl text-white relative overflow-hidden flex-1 min-h-[300px] flex flex-col">
                <div className="absolute top-0 right-0 w-20 h-20 bg-yellow-400/10 rounded-full blur-2xl -mr-5 -mt-5"></div>
                
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2 relative z-10 text-slate-200">
                    <span>📌 备忘录</span>
                </h3>
                
                <div className="flex gap-2 mb-4 relative z-10">
                    <input className="flex-1 bg-white/10 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none focus:bg-white/20 transition-all placeholder-slate-400 text-white" placeholder="Type a note..." value={newMemoContent} onChange={e => setNewMemoContent(e.target.value)} onKeyDown={e => e.key === "Enter" && addMemo()} />
                    <button onClick={addMemo} className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 px-3 rounded-xl text-lg font-bold transition-colors">+</button>
                </div>

                <div className="space-y-2 overflow-y-auto custom-scrollbar flex-1 relative z-10 pr-1">
                    {memos.map(m => (
                        <div key={m.id} className="group flex justify-between items-start gap-3 text-sm text-slate-300 bg-white/5 p-3 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                            <span className="leading-relaxed break-all font-medium">{m.content}</span>
                            <button onClick={() => deleteMemo(m.id)} className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                        </div>
                    ))}
                    {memos.length === 0 && <div className="text-center text-slate-500 text-xs py-10">Empty notes</div>}
                </div>
            </div>

        </aside>
      </div>
    </main>
  );
}
