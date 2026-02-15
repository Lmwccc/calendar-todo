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
  parseISO,
} from "date-fns";
import { supabase } from "@/lib/supabaseClient";
import { Solar, Lunar, HolidayUtil } from "lunar-javascript";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

// --- 类型定义 ---
type Todo = {
  id: string;
  user_id: string;
  day: string;
  text: string;
  completed: boolean;
  inserted_at: string;
  position: number;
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

// 新增看板类型
type BoardColumn = {
  id: string;
  user_id: string;
  title: string;
  position: number;
  created_at: string;
};

type BoardItem = {
  id: string;
  user_id: string;
  column_id: string;
  content: string;
  completed: boolean;
  position: number;
  created_at: string;
};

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

export default function Page() {
  // --- Auth State ---
  const [session, setSession] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // --- Calendar State ---
  const [today, setToday] = useState<Date | null>(null);
  const [monthCursor, setMonthCursor] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState("");
  const todayCellRef = useRef<HTMLDivElement | null>(null);

  // --- Data State ---
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodoText, setNewTodoText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState("");

  const [memos, setMemos] = useState<Memo[]>([]);
  const [newMemoContent, setNewMemoContent] = useState("");

  // --- Board State (New!) ---
  const [boardColumns, setBoardColumns] = useState<BoardColumn[]>([]);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [newItemText, setNewItemText] = useState<{ [key: string]: string }>({}); // map columnId -> text

  const [isBrowser, setIsBrowser] = useState(false);
  useEffect(() => setIsBrowser(true), []);

  // --- 初始化 ---
  useEffect(() => {
    const now = new Date();
    setToday(now);
    setMonthCursor(now);
    setSelectedDay(format(now, "yyyy-MM-dd"));
    setNewCountdownDate(format(addDays(now, 30), "yyyy-MM-dd"));
    const timer = setInterval(() => setToday(new Date()), 60000 * 60);
    return () => clearInterval(timer);
  }, []);

  const dailyQuote = useMemo(() => {
    if (!today) return QUOTES[0];
    const dayIndex = getDate(today) + today.getMonth() * 30; 
    return QUOTES[dayIndex % QUOTES.length];
  }, [today]);

  const getHolidayLabel = (d: Date) => {
    const solar = Solar.fromDate(d);
    const lunar = Lunar.fromDate(d);
    const lunarFestivals = lunar.getFestivals();
    for (const f of lunarFestivals) {
        if (["春节", "元宵节", "端午节", "七夕节", "中秋节", "重阳节", "除夕"].includes(f)) return f;
    }
    const solarFestivals = solar.getFestivals();
    for (const f of solarFestivals) {
        if (["元旦", "妇女节", "劳动节", "儿童节", "教师节", "国庆节", "圣诞节", "情人节"].includes(f)) return f;
    }
    const jieqi = lunar.getJieQi();
    if (jieqi === "清明") return "清明";
    return null;
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- Data Fetching ---
  useEffect(() => {
    if (!session?.user?.id || !monthCursor) return;
    
    const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const start = format(startObj, "yyyy-MM-dd");
    const end = format(endObj, "yyyy-MM-dd");

    const run = async () => {
      // 1. Todos
      const { data: todoData } = await supabase
        .from("todos")
        .select("*")
        .gte("day", start)
        .lte("day", end)
        .order('position', { ascending: true });
      if (todoData) setTodos(todoData as Todo[]);

      // 2. Countdowns
      const { data: cdData } = await supabase
        .from("countdowns")
        .select("*")
        .order("target_date", { ascending: true });
      if (cdData) setCountdowns(cdData as Countdown[]);

      // 3. Memos
      const { data: memoData } = await supabase
        .from("memos")
        .select("*")
        .order("inserted_at", { ascending: false });
      if (memoData) setMemos(memoData as Memo[]);

      // 4. Board Columns (New)
      const { data: colData } = await supabase
        .from("board_columns")
        .select("*")
        .order("created_at", { ascending: true });
      if (colData) setBoardColumns(colData as BoardColumn[]);

      // 5. Board Items (New)
      const { data: itemData } = await supabase
        .from("board_items")
        .select("*")
        .order("position", { ascending: true });
      if (itemData) setBoardItems(itemData as BoardItem[]);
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

  // Sort Todos: Active first, then by position
  const todosByDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    for (const t of todos) {
      const arr = map.get(t.day) ?? [];
      arr.push(t);
      map.set(t.day, arr);
    }
    for (const [day, list] of Array.from(map.entries())) {
        list.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return a.position - b.position;
        });
        map.set(day, list);
    }
    return map;
  }, [todos]);

  const currentDayTodos = useMemo(() => todosByDay.get(selectedDay) || [], [todosByDay, selectedDay]);
  const activeTodos = useMemo(() => currentDayTodos.filter(t => !t.completed), [currentDayTodos]);
  const completedTodos = useMemo(() => currentDayTodos.filter(t => t.completed), [currentDayTodos]);

  // --- Board Logic (New) ---
  // Group items by column_id
  const groupedBoardItems = useMemo(() => {
    const map = new Map<string, BoardItem[]>();
    // Initialize map for all columns
    boardColumns.forEach(c => map.set(c.id, []));
    
    // Fill items
    boardItems.forEach(item => {
        if (map.has(item.column_id)) {
            map.get(item.column_id)?.push(item);
        }
    });

    // Sort: Uncompleted first, then by position/created_at
    for (const [colId, list] of Array.from(map.entries())) {
        list.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return a.created_at.localeCompare(b.created_at); // simple sort by creation time for now
        });
        map.set(colId, list);
    }
    return map;
  }, [boardColumns, boardItems]);

  // --- Actions ---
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

  // --- Todo Actions ---
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const newPos = new Date().getTime(); 
    const { data, error } = await supabase.from("todos").insert({ day: selectedDay, text: newTodoText.trim(), completed: false, position: newPos }).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => [...prev, data as Todo]);
    setNewTodoText("");
  }
  async function toggleTodo(t: Todo) {
    const newStatus = !t.completed;
    const { data, error } = await supabase.from("todos").update({ completed: newStatus }).eq("id", t.id).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x)));
  }
  async function deleteTodo(t: Todo) {
    const { error } = await supabase.from("todos").delete().eq("id", t.id);
    if (!error) setTodos((prev) => prev.filter((x) => x.id !== t.id));
  }
  const startEditing = (t: Todo) => { setEditingId(t.id); setEditText(t.text); };
  const saveEdit = async () => {
    if (!editingId || !editText.trim()) { setEditingId(null); return; }
    const { error } = await supabase.from("todos").update({ text: editText.trim() }).eq("id", editingId);
    if (error) alert(error.message);
    else setTodos(prev => prev.map(t => t.id === editingId ? { ...t, text: editText.trim() } : t));
    setEditingId(null);
  };
  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(activeTodos);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    const newOrderActive = items.map((item, index) => ({...item, position: index * 1000 + 1000}));
    const otherTodos = todos.filter(t => t.day !== selectedDay || t.completed);
    setTodos([...otherTodos, ...newOrderActive]);
    for (const update of newOrderActive) await supabase.from("todos").update({ position: update.position }).eq("id", update.id);
  };

  // --- Board Actions (New) ---
  async function addBoardColumn() {
    if (!newColumnTitle.trim()) return;
    
    // 修改点：增加了 user_id 字段
    const { data, error } = await supabase.from("board_columns").insert({ 
        title: newColumnTitle.trim(),
        user_id: session.user.id  // <--- 关键修正：带上用户ID
    }).select("*").single();

    if (error) return alert(error.message);
    setBoardColumns(prev => [...prev, data as BoardColumn]);
    setNewColumnTitle("");
  }
  async function deleteBoardColumn(id: string) {
    if (!confirm("确定要删除这个科目吗？里面的任务也会被删除。")) return;
    const { error } = await supabase.from("board_columns").delete().eq("id", id);
    if (!error) {
        setBoardColumns(prev => prev.filter(c => c.id !== id));
        setBoardItems(prev => prev.filter(i => i.column_id !== id));
    }
  }
  async function addBoardItem(columnId: string) {
    const text = newItemText[columnId];
    if (!text?.trim()) return;

    // 修改点：增加了 user_id 字段
    const { data, error } = await supabase.from("board_items").insert({ 
        column_id: columnId, 
        content: text.trim(),
        user_id: session.user.id // <--- 关键修正：带上用户ID
    }).select("*").single();

    if (error) return alert(error.message);
    setBoardItems(prev => [...prev, data as BoardItem]);
    setNewItemText(prev => ({...prev, [columnId]: ""}));
  }
  async function toggleBoardItem(item: BoardItem) {
    const newStatus = !item.completed;
    const { data, error } = await supabase.from("board_items").update({ completed: newStatus }).eq("id", item.id).select("*").single();
    if (error) return alert(error.message);
    setBoardItems(prev => prev.map(i => i.id === item.id ? (data as BoardItem) : i));
  }
  async function deleteBoardItem(id: string) {
    const { error } = await supabase.from("board_items").delete().eq("id", id);
    if (!error) setBoardItems(prev => prev.filter(i => i.id !== id));
  }

  // --- Other Actions ---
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
  function getCountdownInfo(targetDateStr: string, insertedAtStr: string) {
    if (!today) return { days: 0, progress: 0, isPast: false };
    const now = new Date();
    const target = parseISO(targetDateStr);
    target.setHours(0,0,0,0);
    const todayZero = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = parseISO(insertedAtStr);
    start.setHours(0,0,0,0);
    const diffDays = differenceInDays(target, todayZero);
    const isPast = diffDays < 0;
    const daysAbs = Math.abs(diffDays);
    let progress = 0;
    if (isPast) progress = 100; 
    else {
        const totalDuration = differenceInDays(target, start);
        const daysGone = differenceInDays(todayZero, start);
        if (totalDuration <= 0) progress = 100;
        else progress = Math.min(100, Math.max(5, (daysGone / totalDuration) * 100));
    }
    return { days: daysAbs, progress, isPast };
  }

  if (!today || !monthCursor) return <div className="min-h-screen flex items-center justify-center bg-[#F0F3FA]"><div className="text-slate-400">Loading calendar...</div></div>;
  if (!session) { /* Login Form Omitted for brevity, assume same as before */ 
    return (
        <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#E0EAFC] to-[#CFDEF3]">
          <div className="w-full max-w-md bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8 space-y-6">
             <div className="text-center space-y-2"><h1 className="text-3xl font-bold text-gray-800">Welcome Back</h1></div>
             <div className="space-y-4">
              <input className="w-full bg-white/50 border rounded-2xl px-5 py-3 outline-none" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input type="password" className="w-full bg-white/50 border rounded-2xl px-5 py-3 outline-none" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button className="w-full rounded-2xl bg-blue-500 text-white font-bold py-3.5" onClick={handleAuth}>{loading ? "处理中..." : authMode === "login" ? "登录" : "注册"}</button>
             </div>
             <button className="w-full text-center text-sm text-blue-600" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "去注册" : "去登录"}</button>
          </div>
        </main>
      );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-[#F4F7FE] via-[#F0F3FA] to-[#E6EEFA] text-slate-800 font-sans flex flex-col gap-8">
      
      {/* Upper Section: Calendar & Widgets */}
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 md:gap-8 w-full">
        
        {/* === Left: Calendar === */}
        <div className="space-y-6 flex flex-col">
          <div className="bg-white/60 backdrop-blur-xl rounded-[2rem] shadow-xl border border-white/60 p-6 md:p-8 flex-1 flex flex-col">
            <header className="flex items-center justify-between mb-8 relative">
              <div className="flex items-center gap-4 bg-white/50 px-2 py-1 rounded-2xl border border-white/50 shadow-sm z-10">
                <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white text-slate-500">‹</button>
                <h2 className="text-xl font-bold text-slate-700 min-w-[100px] text-center">{monthLabel}</h2>
                <button onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white text-slate-500">›</button>
              </div>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:flex flex-col items-center pointer-events-none">
                  <div className="text-3xl font-black text-slate-800">{today ? format(today, "M月d日") : "..."}</div>
                  <div className="text-[10px] font-bold text-blue-400 tracking-[0.2em] uppercase">TODAY</div>
              </div>
              <div className="flex gap-3 z-10">
                <button onClick={() => { const n = new Date(); setMonthCursor(n); setSelectedDay(format(n, "yyyy-MM-dd")); }} className="px-4 py-2 rounded-xl bg-white/50 border text-sm font-medium text-slate-600 hover:bg-white">回到今天</button>
                <button onClick={logout} className="px-4 py-2 rounded-xl bg-red-50/50 border border-red-100 text-sm font-medium text-red-500 hover:bg-red-100">退出</button>
              </div>
            </header>

            <div className="grid grid-cols-7 mb-4">
              {["日", "一", "二", "三", "四", "五", "六"].map((w, i) => (
                <div key={w} className={`text-center text-xs font-bold uppercase ${i===0 || i===6 ? "text-orange-400" : "text-slate-400"}`}>{w}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2 md:gap-4 flex-1">
              {calendarDays.map((d) => {
                const key = format(d, "yyyy-MM-dd");
                const isCurrentMonth = isSameMonth(d, monthCursor);
                if (!isCurrentMonth) return (
                    <div key={key} className="min-h-[60px] md:min-h-[100px] opacity-30 grayscale pointer-events-none p-2"><span className="text-sm font-bold text-slate-400">{format(d, "d")}</span></div>
                );
                const isToday = isSameDay(d, today);
                const isSelected = key === selectedDay;
                const holiday = getHolidayLabel(d);
                const dayTodos = todosByDay.get(key) ?? [];
                return (
                  <div key={key} ref={isToday ? todayCellRef : null} onClick={() => setSelectedDay(key)}
                    className={`relative rounded-2xl p-2 md:p-3 transition-all cursor-pointer border flex flex-col justify-between
                      ${isSelected ? "bg-white border-blue-200 shadow-lg scale-[1.02] z-10" : "bg-white/30 border-transparent hover:bg-white/80"}
                      min-h-[80px] md:min-h-[110px]`}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full ${isToday ? "bg-blue-500 text-white" : "text-slate-600"}`}>{format(d, "d")}</span>
                      {holiday && <span className="text-[10px] font-bold text-red-500 bg-red-100/80 px-1.5 py-0.5 rounded-md scale-90 origin-top-right">{holiday}</span>}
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

          {/* Bottom: Todos with Drag & Drop */}
          <div className="bg-white/70 backdrop-blur-xl rounded-[2rem] p-6 md:p-8 shadow-lg border border-white/60">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                 <div className="flex items-center gap-3">
                     <div className="bg-blue-100 text-blue-600 p-3 rounded-2xl"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>
                     <div>
                        <h3 className="font-bold text-xl text-slate-800 flex items-center gap-2">{format(new Date(selectedDay), "M月d日")} 待办</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{activeTodos.length} remaining</p>
                     </div>
                 </div>
                 <div className="flex gap-2">
                    <input className="flex-1 min-w-[200px] bg-white border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-400/50 transition-all text-sm shadow-sm" placeholder="添加新计划..." value={newTodoText} onChange={e => setNewTodoText(e.target.value)} onKeyDown={e => e.key === "Enter" && addTodo()} />
                    <button onClick={addTodo} className="bg-slate-800 hover:bg-black text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg active:scale-95">添加</button>
                 </div>
             </div>
             <div className="space-y-3">
                {isBrowser && (
                    <DragDropContext onDragEnd={onDragEnd}>
                        <Droppable droppableId="active-todos">
                            {(provided) => (
                                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                                    {activeTodos.map((t, index) => (
                                        <Draggable key={t.id} draggableId={t.id} index={index}>
                                            {(provided, snapshot) => (
                                                <div ref={provided.innerRef} {...provided.draggableProps} className={`group flex items-center justify-between p-3 bg-white rounded-2xl border ${snapshot.isDragging ? "shadow-2xl border-blue-400 rotate-1" : "border-slate-100 hover:border-blue-200 hover:shadow-md"} transition-all duration-200`}>
                                                    <div {...provided.dragHandleProps} className="mr-2 text-slate-300 cursor-grab hover:text-slate-500"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg></div>
                                                    <div className="flex items-center gap-4 flex-1">
                                                        <div className="w-6 h-6 rounded-full border-2 border-blue-400 hover:bg-blue-50 cursor-pointer flex-shrink-0" onClick={() => toggleTodo(t)} />
                                                        {editingId === t.id ? (
                                                            <input autoFocus className="flex-1 bg-blue-50 px-2 py-1 rounded outline-none text-slate-700 font-medium" value={editText} onChange={(e) => setEditText(e.target.value)} onBlur={saveEdit} onKeyDown={(e) => e.key === "Enter" && saveEdit()} />
                                                        ) : ( <span onDoubleClick={() => startEditing(t)} className="text-base font-medium text-slate-700 select-none cursor-text" title="双击编辑">{t.text}</span> )}
                                                    </div>
                                                    <button onClick={() => deleteTodo(t)} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-300 hover:bg-red-50 hover:text-red-50 transition-all opacity-0 group-hover:opacity-100"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </DragDropContext>
                )}
                {completedTodos.length > 0 && (
                    <div className="pt-4 border-t border-slate-100/50">
                        <div className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider">Completed</div>
                        <div className="space-y-3 opacity-60">
                            {completedTodos.map(t => (
                                <div key={t.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-transparent">
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center cursor-pointer" onClick={() => toggleTodo(t)}><svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                                        <span className="text-base font-medium text-slate-300 line-through decoration-2">{t.text}</span>
                                    </div>
                                    <button onClick={() => deleteTodo(t)} className="text-slate-300 hover:text-red-400"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {activeTodos.length === 0 && completedTodos.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-300">
                        <div className="text-4xl mb-2">☕️</div>
                        <p className="text-sm font-medium">今天任务已清空，去享受生活吧！</p>
                    </div>
                )}
             </div>
          </div>
        </div>

        {/* === Right: Sidebar === */}
        <aside className="space-y-6 flex flex-col">
            <div className="bg-[#1E293B] rounded-[2rem] p-8 shadow-xl text-white relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl -ml-10 -mb-10"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4 text-blue-300 text-xs font-bold tracking-widest uppercase"><span>💡 Daily Inspiration</span></div>
                    <blockquote className="font-serif text-lg leading-relaxed text-slate-100">“{dailyQuote}”</blockquote>
                    <div className="mt-4 flex justify-end"><span className="text-4xl opacity-80 group-hover:scale-110 transition-transform">🧑‍🚀</span></div>
                </div>
            </div>

            <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-6 shadow-lg border border-white/60">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-lg text-slate-700 flex items-center gap-2">⏳ 日子</h3>
                    <div className="flex gap-2">
                        <input className="w-24 bg-slate-50 border-none rounded-lg px-2 py-1 text-xs outline-none" placeholder="Title" value={newCountdownTitle} onChange={e => setNewCountdownTitle(e.target.value)} />
                        <input type="date" className="w-6 bg-slate-50 rounded-lg text-xs outline-none" value={newCountdownDate} onChange={e => setNewCountdownDate(e.target.value)} />
                        <button onClick={addCountdown} className="w-6 h-6 bg-blue-500 text-white rounded-lg flex items-center justify-center text-xs font-bold hover:bg-blue-600">+</button>
                    </div>
                </div>
                <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                    {countdowns.map(c => {
                        const { days, progress, isPast } = getCountdownInfo(c.target_date, c.inserted_at);
                        return (
                            <div key={c.id} className="group relative bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition-all">
                                <div className="flex justify-between items-end mb-2">
                                    <div><div className="font-bold text-slate-700 text-base">{c.title}</div><div className="text-xs text-slate-400 font-medium">{isPast ? "Since " : "Target: "}{c.target_date}</div></div>
                                    <div className="text-right"><div className={`text-2xl font-black ${isPast ? "text-orange-500" : "text-blue-500"}`}>{days}<span className="text-xs font-bold text-slate-400 ml-1">{isPast ? "DAYS SINCE" : "DAYS LEFT"}</span></div></div>
                                </div>
                                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all duration-1000 ${isPast ? "bg-orange-400" : "bg-gradient-to-r from-blue-400 to-purple-400"}`} style={{width: `${progress}%`}}></div></div>
                                <button onClick={() => deleteCountdown(c.id)} className="absolute top-2 right-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                            </div>
                        )
                    })}
                </div>
            </div>

            <div className="bg-amber-50/60 backdrop-blur-xl rounded-[2rem] p-6 shadow-xl border border-amber-100/50 flex-1 min-h-[300px] flex flex-col relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-yellow-400/20 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-orange-300/10 rounded-full blur-2xl"></div>
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2 relative z-10 text-slate-700"><span>📌 备忘录</span></h3>
                <div className="flex gap-2 mb-4 relative z-10">
                    <input className="flex-1 bg-white/50 border border-amber-200/50 rounded-xl px-3 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-amber-200 transition-all placeholder-slate-400 text-slate-700" placeholder="记点什么..." value={newMemoContent} onChange={e => setNewMemoContent(e.target.value)} onKeyDown={e => e.key === "Enter" && addMemo()} />
                    <button onClick={addMemo} className="bg-amber-400 hover:bg-amber-500 text-white px-3 rounded-xl text-lg font-bold transition-colors shadow-sm">+</button>
                </div>
                <div className="space-y-2 overflow-y-auto custom-scrollbar flex-1 relative z-10 pr-1">
                    {memos.map(m => (
                        <div key={m.id} className="group flex justify-between items-start gap-3 text-sm text-slate-600 bg-white/40 p-3 rounded-xl border border-amber-100/50 hover:bg-white/80 transition-all shadow-sm">
                            <span className="leading-relaxed break-all font-medium">{m.content}</span>
                            <button onClick={() => deleteMemo(m.id)} className="text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                        </div>
                    ))}
                    {memos.length === 0 && <div className="text-center text-slate-400 text-xs py-10">Empty notes</div>}
                </div>
            </div>
        </aside>
      </div>

      {/* === New Section: Long-term Board (Kanban) === */}
      <section className="max-w-[1400px] mx-auto w-full pb-10">
        <header className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <span>🚀 长期备考看板</span>
                <span className="text-sm font-medium px-3 py-1 bg-blue-100 text-blue-600 rounded-full">Subject Progress</span>
            </h2>
        </header>
        
        {/* Horizontal Scroll Container */}
        <div className="flex gap-6 overflow-x-auto pb-4 custom-scrollbar items-start min-h-[400px]">
            {boardColumns.map(col => {
                const items = groupedBoardItems.get(col.id) || [];
                const progress = items.length > 0 ? items.filter(i => i.completed).length / items.length * 100 : 0;
                
                return (
                    <div key={col.id} className="min-w-[280px] w-[280px] bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl flex flex-col max-h-[500px] shadow-sm hover:shadow-lg transition-all">
                        {/* Column Header */}
                        <div className="p-4 border-b border-white/50 flex justify-between items-center bg-white/30 rounded-t-2xl">
                            <div>
                                <h3 className="font-bold text-slate-700">{col.title}</h3>
                                <div className="text-xs text-slate-400 font-medium mt-0.5 flex items-center gap-2">
                                    <span>{items.filter(i => i.completed).length}/{items.length} Done</span>
                                </div>
                            </div>
                            <button onClick={() => deleteBoardColumn(col.id)} className="text-slate-300 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                        </div>
                        {/* Progress Bar Line */}
                        <div className="h-1 w-full bg-slate-100">
                             <div className="h-full bg-blue-400 transition-all duration-500" style={{ width: `${progress}%` }} />
                        </div>

                        {/* Items List */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                            {items.map(item => (
                                <div key={item.id} className={`group flex items-start gap-2 p-2 rounded-xl border transition-all ${item.completed ? "bg-slate-50 border-transparent opacity-60" : "bg-white border-white/50 hover:border-blue-200 shadow-sm"}`}>
                                    <div onClick={() => toggleBoardItem(item)} className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center cursor-pointer flex-shrink-0 ${item.completed ? "bg-slate-200 border-slate-200" : "border-slate-300 hover:border-blue-400"}`}>
                                        {item.completed && <svg className="w-2.5 h-2.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                    </div>
                                    <span className={`text-sm leading-tight break-all flex-1 ${item.completed ? "text-slate-400 line-through" : "text-slate-700"}`}>{item.content}</span>
                                    <button onClick={() => deleteBoardItem(item.id)} className="text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                </div>
                            ))}
                        </div>

                        {/* Add Item Input */}
                        <div className="p-3 pt-0">
                            <input 
                                className="w-full bg-white/50 border border-white/50 rounded-xl px-3 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all placeholder-slate-400" 
                                placeholder="+ Add task" 
                                value={newItemText[col.id] || ""}
                                onChange={e => setNewItemText({...newItemText, [col.id]: e.target.value})}
                                onKeyDown={e => e.key === "Enter" && addBoardItem(col.id)}
                            />
                        </div>
                    </div>
                )
            })}

            {/* Add Column Button */}
            <div className="min-w-[280px] h-[100px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 p-4 hover:border-blue-300 hover:bg-blue-50/50 transition-all group">
                <input 
                    className="bg-transparent text-center outline-none placeholder-slate-400 font-bold text-slate-600 group-hover:placeholder-blue-300 w-full"
                    placeholder="New Subject Title..."
                    value={newColumnTitle}
                    onChange={e => setNewColumnTitle(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addBoardColumn()}
                />
                <button onClick={addBoardColumn} className="w-8 h-8 bg-slate-200 rounded-full text-slate-500 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all">+</button>
            </div>
        </div>
      </section>

    </main>
  );
}
