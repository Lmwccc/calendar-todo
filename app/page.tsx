"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  subDays,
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
  getHours,
  isWithinInterval,
} from "date-fns";
import { zhCN } from "date-fns/locale";
import { supabase } from "@/lib/supabaseClient";
import { Solar, Lunar, HolidayUtil } from "lunar-javascript";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { createWorker } from "tesseract.js";
import { useChat } from "ai/react";
import Sidebar from "@/components/Sidebar";

// --- 类型定义 ---
type Todo = { id: string; user_id: string; day: string; text: string; completed: boolean; inserted_at: string; position: number; };
type Countdown = { id: string; user_id: string; title: string; target_date: string; inserted_at: string; position: number; };
type Memo = { id: string; user_id: string; content: string; inserted_at: string; position: number; };
type BoardColumn = { id: string; user_id: string; title: string; position: number; created_at: string; };
type BoardItem = { id: string; user_id: string; column_id: string; content: string; completed: boolean; position: number; created_at: string; };
type EditTarget = { id: string, type: 'TODO' | 'COUNTDOWN' | 'MEMO' | 'COL' | 'ITEM' };

export default function Page() {
  // --- Auth State ---
  const [session, setSession] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // --- Data State ---
  const [todos, setTodos] = useState<Todo[]>([]);
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [memos, setMemos] = useState<Memo[]>([]);
  const [boardColumns, setBoardColumns] = useState<BoardColumn[]>([]);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
    
  // --- UI State ---
  const [today, setToday] = useState<Date | null>(null);
  const [monthCursor, setMonthCursor] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState("");
  const [newTodoText, setNewTodoText] = useState("");
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editText, setEditText] = useState("");
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState("");
  const [newMemoContent, setNewMemoContent] = useState("");
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [newItemText, setNewItemText] = useState<{ [key: string]: string }>({});
    
  // --- Refs ---
  const todayCellRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
    
  // --- Loading States ---
  const [isRecognizing, setIsRecognizing] = useState<{ [key: string]: boolean }>({});
  const [activeUploadColId, setActiveUploadColId] = useState<string | null>(null);
  const [isBrowserReady, setIsBrowserReady] = useState(false);

  useEffect(() => setIsBrowserReady(true), []);

  // --- 1. AI 全知上下文 (Context) ---
  const aiContextData = useMemo(() => {
    const currentDateObj = selectedDay ? parseISO(selectedDay) : new Date();
    const currentRealTime = new Date(); 
    const currentHour = getHours(currentRealTime);
    
    let timePeriod = '白天';
    if (currentHour >= 5 && currentHour < 11) timePeriod = '上午';
    else if (currentHour >= 11 && currentHour < 14) timePeriod = '中午';
    else if (currentHour >= 14 && currentHour < 18) timePeriod = '下午';
    else if (currentHour >= 18 && currentHour < 23) timePeriod = '晚上';
    else timePeriod = '深夜';

    const nowStr = `${format(currentDateObj, "yyyy年M月d日 EEEE", { locale: zhCN })} ${timePeriod}`;
    const nearestCountdown = countdowns.length > 0 ? countdowns[0] : null;
    const daysLeft = nearestCountdown ? differenceInDays(parseISO(nearestCountdown.target_date), new Date()) : '未知';
    const todayTodos = todos.filter(t => t.day === selectedDay);
    
    const pastStart = subDays(currentDateObj, 3);
    const pastEnd = subDays(currentDateObj, 1);
    const pastHistory = todos
        .filter(t => {
            const tDate = parseISO(t.day);
            return isWithinInterval(tDate, { start: pastStart, end: pastEnd }) && t.completed;
        })
        .map(t => `${t.day}: ${t.text}`);

    const futureStart = addDays(currentDateObj, 1);
    const futureEnd = addDays(currentDateObj, 5);
    const futurePlans = todos
        .filter(t => {
            const tDate = parseISO(t.day);
            return isWithinInterval(tDate, { start: futureStart, end: futureEnd });
        })
        .map(t => `${t.day}: ${t.text}`);

    const boardSummary = boardColumns.map(col => {
        const items = boardItems.filter(i => i.column_id === col.id);
        const done = items.filter(i => i.completed).length;
        return `${col.title}(${done}/${items.length})`;
    });

    const memoSummary = memos.slice(0, 5).map(m => m.content);

    return {
      nowStr, timePeriod, daysLeft,
      targetName: nearestCountdown?.title || '考试',
      todayTotal: todayTodos.length,
      todayDone: todayTodos.filter(t => t.completed).length,
      todayTaskNames: todayTodos.map(t => `${t.text}(${t.completed?'√':'×'})`),
      completedTaskNames: todayTodos.filter(t => t.completed).map(t => t.text),
      pendingTaskNames: todayTodos.filter(t => !t.completed).map(t => t.text),
      pastHistory: pastHistory.length > 0 ? pastHistory : ['无'],
      futurePlans: futurePlans.length > 0 ? futurePlans : ['无'],
      boardStatus: boardSummary.length > 0 ? boardSummary : ['无'],
      memoContent: memoSummary.length > 0 ? memoSummary : ['无']
    };
  }, [countdowns, todos, selectedDay, boardColumns, boardItems, memos]);

  // --- 2. 初始化 AI Chat ---
  const { messages, input, handleInputChange, handleSubmit, append, setMessages } = useChat({
    api: '/api/chat',
    body: { userId: session?.user?.id, contextData: aiContextData },
  });

  useEffect(() => {
    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // --- Initialization ---
  useEffect(() => {
    const now = new Date();
    setToday(now);
    setMonthCursor(now);
    setSelectedDay(format(now, "yyyy-MM-dd"));
    setNewCountdownDate(format(addDays(now, 30), "yyyy-MM-dd"));
    const timer = setInterval(() => setToday(new Date()), 60000 * 60);
    return () => clearInterval(timer);
  }, []);

  const getHolidayLabel = (d: Date) => {
    const solar = Solar.fromDate(d);
    const lunar = Lunar.fromDate(d);
    const lunarFestivals = lunar.getFestivals();
    for (const f of lunarFestivals) { if (["春节", "元宵节", "端午节", "七夕节", "中秋节", "重阳节", "除夕"].includes(f)) return f; }
    const solarFestivals = solar.getFestivals();
    for (const f of solarFestivals) { if (["元旦", "妇女节", "劳动节", "儿童节", "教师节", "国庆节", "圣诞节", "情人节"].includes(f)) return f; }
    const jieqi = lunar.getJieQi(); if (jieqi === "清明") return "清明"; return null;
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id || !monthCursor) return;
    const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const start = format(startObj, "yyyy-MM-dd");
    const end = format(endObj, "yyyy-MM-dd");

    const run = async () => {
      const { data: t } = await supabase.from("todos").select("*").gte("day", start).lte("day", end).order('position'); if(t) setTodos(t as Todo[]);
      const { data: c } = await supabase.from("countdowns").select("*").order("position"); if(c) setCountdowns(c as Countdown[]);
      const { data: m } = await supabase.from("memos").select("*").order("position"); if(m) setMemos(m as Memo[]);
      const { data: bc } = await supabase.from("board_columns").select("*").order("position"); if(bc) setBoardColumns(bc as BoardColumn[]);
      const { data: bi } = await supabase.from("board_items").select("*").order("position"); if(bi) setBoardItems(bi as BoardItem[]);
      
      const { data: chatData } = await supabase.from('ai_chats').select('*').order('created_at', { ascending: true }).limit(30);
      if (chatData && chatData.length > 0) {
          setMessages(chatData.map(m => ({ id: m.id, role: m.role as any, content: m.content })));
      }

      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const lastLogin = localStorage.getItem('last_login_date');
      if (lastLogin !== todayStr) {
          setTimeout(() => {
              append({ 
                  role: 'user', 
                  content: `[系统事件]: 文哥今天第一次登录，现在时间是${new Date().getHours()}点。请根据时间主动热情地打个招呼！` 
              });
              localStorage.setItem('last_login_date', todayStr);
          }, 1500);
      }
    };
    run();
  }, [session?.user?.id, monthCursor, setMessages, append]);

  // --- Logic Helpers ---
  const calendarDays = useMemo(() => {
    if (!monthCursor) return [];
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthCursor]);
  
  const todosByDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    todos.forEach(t => { const arr = map.get(t.day) ?? []; arr.push(t); map.set(t.day, arr); });
    for (const [day, list] of Array.from(map.entries())) {
        list.sort((a, b) => (a.completed !== b.completed) ? (a.completed ? 1 : -1) : a.position - b.position);
        map.set(day, list);
    }
    return map;
  }, [todos]);
  const currentDayTodos = useMemo(() => todosByDay.get(selectedDay) || [], [todosByDay, selectedDay]);
  const activeTodos = useMemo(() => currentDayTodos.filter(t => !t.completed), [currentDayTodos]);
  const completedTodos = useMemo(() => currentDayTodos.filter(t => t.completed), [currentDayTodos]);

  const groupedBoardItems = useMemo(() => {
    const map = new Map<string, BoardItem[]>();
    boardColumns.forEach(c => map.set(c.id, []));
    boardItems.forEach(item => { if (map.has(item.column_id)) map.get(item.column_id)?.push(item); });
    for (const [colId, list] of Array.from(map.entries())) {
        list.sort((a, b) => (a.completed !== b.completed) ? (a.completed ? 1 : -1) : a.position - b.position);
        map.set(colId, list);
    }
    return map;
  }, [boardColumns, boardItems]);

  // --- Interactions ---
  async function handleAuth() { setLoading(true); if (authMode === "signup") { const { error } = await supabase.auth.signUp({ email, password }); if (error) alert(error.message); else alert("注册成功！"); } else { const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) alert(error.message); } setLoading(false); }
  async function logout() { await supabase.auth.signOut(); }

  const handleAddTodoWithAI = async () => {
      if (!newTodoText.trim()) return;
      await addTodo();
      append({ role: 'user', content: `[系统事件]: 文哥刚刚新增了一个待办事项：“${newTodoText}”，请确认并给予鼓励。` });
  };
  const handleToggleTodoWithAI = async (t: Todo) => {
    await toggleTodo(t);
    if (!t.completed) append({ role: 'user', content: `[系统事件]: 文哥刚刚完成了任务“${t.text}”，快夸夸他！` });
  };
  const handleAddCountdownWithAI = async () => {
      await addCountdown();
      append({ role: 'user', content: `[系统事件]: 文哥定了一个新目标“${newCountdownTitle}”，鼓励一下！` });
  };
  const handleToggleBoardItemWithAI = async (item: BoardItem) => {
      await toggleBoardItem(item);
      if (!item.completed) {
          const colTitle = boardColumns.find(c => c.id === item.column_id)?.title || '未知科目';
          append({ role: 'user', content: `[系统事件]: 文哥在看板的【${colTitle}】列中完成了任务：“${item.content}”。求夸奖！` });
      }
  };

  // --- CRUD ---
  async function addTodo() { if (!newTodoText.trim()) return; const newPos = new Date().getTime(); const { data, error } = await supabase.from("todos").insert({ day: selectedDay, text: newTodoText.trim(), completed: false, position: newPos, user_id: session.user.id }).select("*").single(); if (error) return alert(error.message); setTodos((prev) => [...prev, data as Todo]); setNewTodoText(""); }
  async function toggleTodo(t: Todo) { const newStatus = !t.completed; const { data, error } = await supabase.from("todos").update({ completed: newStatus }).eq("id", t.id).select("*").single(); if (error) return alert(error.message); setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x))); }
  async function deleteTodo(t: Todo) { const { error } = await supabase.from("todos").delete().eq("id", t.id); if (!error) setTodos((prev) => prev.filter((x) => x.id !== t.id)); }
  async function addCountdown() { if (!newCountdownTitle.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("countdowns").insert({ title: newCountdownTitle.trim(), target_date: newCountdownDate, user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); await supabase.from("todos").insert({ day: newCountdownDate, text: `📅 ${newCountdownTitle.trim()}`, user_id: session.user.id, completed: false, position: pos }); setCountdowns((prev) => [...prev, data as Countdown]); setNewCountdownTitle(""); }
  async function deleteCountdown(id: string) { const { error } = await supabase.from("countdowns").delete().eq("id", id); if (!error) setCountdowns((prev) => prev.filter((x) => x.id !== id)); }
  async function addMemo() { if (!newMemoContent.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("memos").insert({ content: newMemoContent.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setMemos((prev) => [data as Memo, ...prev]); setNewMemoContent(""); }
  async function deleteMemo(id: string) { const { error } = await supabase.from("memos").delete().eq("id", id); if (!error) setMemos((prev) => prev.filter((x) => x.id !== id)); }
  async function addBoardColumn() { if (!newColumnTitle.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_columns").insert({ title: newColumnTitle.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardColumns(prev => [...prev, data as BoardColumn]); setNewColumnTitle(""); }
  async function deleteBoardColumn(id: string) { if (!confirm("Delete?")) return; const { error } = await supabase.from("board_columns").delete().eq("id", id); if (!error) { setBoardColumns(prev => prev.filter(c => c.id !== id)); setBoardItems(prev => prev.filter(i => i.column_id !== id)); } }
  async function addBoardItem(columnId: string, textOverride?: string) { const text = textOverride || newItemText[columnId]; if (!text?.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_items").insert({ column_id: columnId, content: text.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardItems(prev => [...prev, data as BoardItem]); if (!textOverride) setNewItemText(prev => ({...prev, [columnId]: ""})); }
  async function toggleBoardItem(item: BoardItem) { const newStatus = !item.completed; const { data, error } = await supabase.from("board_items").update({ completed: newStatus }).eq("id", item.id).select("*").single(); if (error) return alert(error.message); setBoardItems(prev => prev.map(i => i.id === item.id ? (data as BoardItem) : i)); }
  async function deleteBoardItem(id: string) { const { error } = await supabase.from("board_items").delete().eq("id", id); if (!error) setBoardItems(prev => prev.filter(i => i.id !== id)); }
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => { /* unchanged logic */ };
  const triggerImageUpload = (colId: string) => { setActiveUploadColId(colId); fileInputRef.current?.click(); };
  const startEdit = (id: string, text: string, type: EditTarget['type']) => { setEditTarget({ id, type }); setEditText(text); };
  const saveEdit = async () => { if (!editTarget || !editText.trim()) { setEditTarget(null); return; } const { id, type } = editTarget; const text = editText.trim(); if (type === 'TODO') { await supabase.from("todos").update({ text }).eq("id", id); setTodos(prev => prev.map(i => i.id === id ? { ...i, text } : i)); } else if (type === 'COUNTDOWN') { await supabase.from("countdowns").update({ title: text }).eq("id", id); setCountdowns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); } else if (type === 'MEMO') { await supabase.from("memos").update({ content: text }).eq("id", id); setMemos(prev => prev.map(i => i.id === id ? { ...i, content: text } : i)); } else if (type === 'COL') { await supabase.from("board_columns").update({ title: text }).eq("id", id); setBoardColumns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); } else if (type === 'ITEM') { await supabase.from("board_items").update({ content: text }).eq("id", id); setBoardItems(prev => prev.map(i => i.id === id ? { ...i, content: text } : i)); } setEditTarget(null); };
  const renderEditInput = () => ( <input autoFocus className="flex-1 bg-blue-50/50 px-2 py-1 rounded outline-none text-slate-700 font-medium min-w-0" value={editText} onChange={(e) => setEditText(e.target.value)} onBlur={saveEdit} onKeyDown={(e) => e.key === "Enter" && saveEdit()} /> );
  
  const getCountdownInfo = (targetDateStr: string, insertedAtStr: string) => { 
      if (!today) return { days: 0, progress: 0, isPast: false }; 
      const now = new Date(); const target = parseISO(targetDateStr); target.setHours(0,0,0,0); const start = parseISO(insertedAtStr); start.setHours(0,0,0,0); 
      const diffDays = differenceInDays(target, new Date(now.getFullYear(), now.getMonth(), now.getDate())); const isPast = diffDays < 0; const daysAbs = Math.abs(diffDays); 
      let progress = 0; if (isPast) progress = 100; else { const total = differenceInDays(target, start); const gone = differenceInDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), start); progress = total<=0 ? 100 : Math.min(100, Math.max(5, (gone/total)*100)); } 
      return { days: daysAbs, progress, isPast }; 
  };
  
  const onDragEnd = async (result: DropResult) => { 
      const { source, destination, type } = result; if (!destination) return; 
      if (type==="TODO") { const items=Array.from(activeTodos); const [moved]=items.splice(source.index,1); items.splice(destination.index,0,moved); const newItems=items.map((i,idx)=>({...i,position:idx*1000+1000})); const others=todos.filter(t=>t.day!==selectedDay||t.completed); setTodos([...others,...newItems]); for(const i of newItems) await supabase.from("todos").update({position:i.position}).eq("id",i.id); } 
  };

  if (!session) return <div className="min-h-screen flex items-center justify-center p-4 bg-[#EAF1FB]"><div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 space-y-6"><div className="text-center space-y-2"><h1 className="text-3xl font-bold text-gray-800">Welcome Back</h1></div><div className="space-y-4"><input className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 outline-none focus:border-blue-300" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} /><input type="password" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 outline-none focus:border-blue-300" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} /><button className="w-full rounded-2xl bg-black text-white font-bold py-3.5" onClick={handleAuth}>{loading ? "处理中..." : authMode === "login" ? "登录" : "注册"}</button></div><button className="w-full text-center text-sm text-slate-500 hover:text-black" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "去注册" : "去登录"}</button></div></div>;

  return (
    <DragDropContext onDragEnd={onDragEnd}>
    {/* 这里新增了外层的 flex 容器，包含侧边栏 */}
    <div className="flex h-screen bg-[#EAF1FB] overflow-hidden">
      
      {/* 渲染左侧导航栏 */}
      <Sidebar />

      {/* 原先的 main 变成了右侧可滚动的区域 */}
      <main className="flex-1 h-full overflow-y-auto p-4 md:p-8 text-slate-800 font-sans flex flex-col gap-6 relative custom-scrollbar">
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageChange} />

        {/* Main Grid: 3 Columns based on image layout */}
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-[1.3fr_1fr_350px] gap-6 w-full items-start">
          
          {/* --- Left Column: Calendar & Countdowns --- */}
          <div className="flex flex-col gap-6 h-full">
            {/* Calendar Card */}
            <div className="bg-white rounded-3xl shadow-sm p-6 flex flex-col">
              <header className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-800">{monthCursor ? format(monthCursor, "M月 yyyy") : "..."}</h2>
                </div>
                <div className="flex gap-2 items-center text-sm font-medium text-slate-400">
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() - 1, 1))} className="hover:text-slate-800 transition-colors">‹</button>
                  <button onClick={() => { const n = new Date(); setMonthCursor(n); setSelectedDay(format(n, "yyyy-MM-dd")); }} className="hover:text-slate-800 transition-colors px-2">Today</button>
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() + 1, 1))} className="hover:text-slate-800 transition-colors">›</button>
                </div>
              </header>
              
              <div className="grid grid-cols-7 mb-2">
                {["日", "一", "二", "三", "四", "五", "六"].map((w) => (<div key={w} className="text-center text-xs font-medium text-slate-400 pb-2">{w}</div>))}
              </div>
              
              <div className="grid grid-cols-7 gap-1 md:gap-2 flex-1">
                {calendarDays.map((d) => {
                  const key = format(d, "yyyy-MM-dd");
                  const isCurrentMonth = isSameMonth(d, monthCursor!);
                  // 非当前月的日期，稍微留点高度并居中对齐
                  if (!isCurrentMonth) return <div key={key} className="min-h-[85px] flex justify-center p-2 opacity-30"><span className="text-sm text-slate-400">{format(d, "d")}</span></div>;
                  
                  const isToday = isSameDay(d, today!);
                  const isSelected = key === selectedDay;
                  const holiday = getHolidayLabel(d);
                  const dayTodos = todosByDay.get(key) ?? [];
                  
                  return (
                    <div key={key} ref={isToday ? todayCellRef : null} onClick={() => setSelectedDay(key)} className={`relative rounded-[14px] p-1 transition-all cursor-pointer flex flex-col items-center ${isSelected ? "border border-blue-400" : "border border-transparent hover:bg-slate-50"} min-h-[85px]`}>
                      
                      {/* 日期数字（按示例图居中） */}
                      <span className={`text-sm mt-1 mb-1 ${isToday ? "font-bold text-blue-500" : "text-slate-600"}`}>{format(d, "d")}</span>

                      {/* 节假日（浅红底色） */}
                      {holiday && <span className="text-[10px] truncate text-[#FF7D7D] bg-[#FFF0F0] px-1.5 py-[3px] rounded w-11/12 text-center mb-[3px]">{holiday === '情人节' ? "Valentine's" : holiday}</span>}

                      {/* 待办事项列表（浅蓝底色，保留齐全显示文字） */}
                      <div className="flex flex-col gap-[3px] w-full overflow-hidden items-center">
                          {dayTodos.map(t => (
                              <div key={t.id} className={`text-[10px] leading-tight truncate px-1 py-[3px] rounded w-11/12 text-center transition-all ${t.completed ? "bg-slate-50 text-slate-300 line-through" : "bg-[#F0F5FF] text-[#638DFE]"}`}>
                                  {t.text}
                              </div>
                          ))}
                      </div>
                      
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Countdowns Card */}
            <div className="bg-white rounded-3xl shadow-sm p-6 flex flex-col flex-1">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-slate-800">Countdown</h3>
                <div className="flex gap-2">
                  <input className="w-20 bg-slate-50 border-none rounded-lg px-2 py-1 text-xs outline-none focus:bg-slate-100" placeholder="标题" value={newCountdownTitle} onChange={e => setNewCountdownTitle(e.target.value)} />
                  <input type="date" className="w-5 text-transparent bg-slate-50 rounded-lg text-xs outline-none cursor-pointer" style={{color:'transparent'}} value={newCountdownDate} onChange={e => setNewCountdownDate(e.target.value)} title="Select date" />
                  <button onClick={handleAddCountdownWithAI} className="text-slate-400 hover:text-black font-bold">+</button>
                </div>
              </div>
              
              {isBrowserReady && (
                  <Droppable droppableId="countdowns" type="COUNTDOWN">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-5">
                              {countdowns.map((c, index) => {
                                  const { days, progress, isPast } = getCountdownInfo(c.target_date, c.inserted_at);
                                  return (
                                      <Draggable key={c.id} draggableId={c.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="group relative cursor-grab active:cursor-grabbing">
                                                  <div className="flex justify-between items-baseline mb-2">
                                                      <div className="font-bold text-slate-800 text-base">
                                                          {editTarget?.id === c.id && editTarget?.type === 'COUNTDOWN' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(c.id, c.title, 'COUNTDOWN')} className="cursor-text">{c.title}</span> )}
                                                      </div>
                                                      <div className="text-right">
                                                          <span className={`text-xl font-bold ${isPast ? "text-slate-500" : "text-slate-800"}`}>{days}</span>
                                                          <span className="text-xs font-medium text-slate-400 ml-1">{isPast ? "DAYS" : "LEFT"}</span>
                                                      </div>
                                                  </div>
                                                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                                      <div className={`h-full rounded-full transition-all duration-1000 ${isPast ? "bg-slate-300" : "bg-blue-300"}`} style={{width: `${progress}%`}}></div>
                                                  </div>
                                                  <button onClick={(e) => {e.stopPropagation(); deleteCountdown(c.id)}} className="absolute top-0 right-16 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" onPointerDown={e => e.stopPropagation()}><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}
                                      </Draggable>
                                  )
                              })}
                              {provided.placeholder}
                          </div>
                      )}
                  </Droppable>
              )}
            </div>
          </div>

          {/* --- Middle Column: Todos & Memos --- */}
          <div className="flex flex-col gap-6 h-full">
            {/* Todos Card */}
            <div className="bg-white rounded-3xl shadow-sm p-6 flex flex-col flex-1 max-h-[500px]">
              <h3 className="font-bold text-lg text-slate-800 mb-4">{format(new Date(selectedDay), "M月d日", { locale: zhCN })} 待办</h3>
              
              <div className="flex gap-2 mb-5">
                <input className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 outline-none focus:border-black transition-all text-sm" placeholder="请加入" value={newTodoText} onChange={e => setNewTodoText(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddTodoWithAI()} />
                <button onClick={handleAddTodoWithAI} className="bg-black text-white px-4 py-2 rounded-xl text-sm transition-all hover:bg-slate-800">添加</button>
              </div>

              <div className="space-y-1 overflow-y-auto custom-scrollbar pr-1 flex-1">
                  {isBrowserReady && (
                      <Droppable droppableId="active-todos" type="TODO">
                          {(provided) => (
                              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                                  {activeTodos.map((t, index) => (
                                      <Draggable key={t.id} draggableId={t.id} index={index}>
                                          {(provided, snapshot) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className={`group flex items-center p-2 rounded-lg transition-all ${snapshot.isDragging ? "shadow-md bg-white rotate-1" : "hover:bg-slate-50"}`}>
                                                  <div {...provided.dragHandleProps} className="mr-2 opacity-0 group-hover:opacity-40 cursor-grab"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg></div>
                                                  <div className="flex items-center gap-3 flex-1">
                                                      <div className="w-4 h-4 rounded border border-slate-300 hover:border-black cursor-pointer flex-shrink-0" onClick={() => handleToggleTodoWithAI(t)} />
                                                      {editTarget?.id === t.id && editTarget?.type === 'TODO' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(t.id, t.text, 'TODO')} className="text-sm font-medium text-slate-700 select-none cursor-text w-full">{t.text}</span> )}
                                                  </div>
                                                  <button onClick={() => deleteTodo(t)} className="w-6 h-6 flex items-center justify-center text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}
                                      </Draggable>
                                  ))}
                                  {provided.placeholder}
                              </div>
                          )}
                      </Droppable>
                  )}
                  {completedTodos.length > 0 && <div className="mt-4 pt-4 border-t border-slate-100 space-y-1">
                      {completedTodos.map(t => (
                          <div key={t.id} className="flex items-center p-2 rounded-lg opacity-50 hover:opacity-80 transition-all">
                              <div className="flex items-center gap-3 flex-1">
                                  <div className="w-4 h-4 rounded border-none bg-slate-200 flex items-center justify-center cursor-pointer" onClick={() => toggleTodo(t)}><svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                                  <span className="text-sm font-medium text-slate-500 line-through">{t.text}</span>
                              </div>
                              <button onClick={() => deleteTodo(t)} className="text-slate-300 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                          </div>
                      ))}
                  </div>}
              </div>
            </div>

            {/* Memos Card */}
            <div className="bg-white rounded-3xl shadow-sm p-6 flex-1 min-h-[250px] flex flex-col">
              <h3 className="font-bold text-lg mb-4 text-slate-800">备忘录</h3>
              {isBrowserReady && (
                  <Droppable droppableId="memos" type="MEMO">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2 overflow-y-auto custom-scrollbar flex-1 pr-1">
                              {memos.map((m, index) => (
                                  <Draggable key={m.id} draggableId={m.id} index={index}>
                                      {(provided) => (
                                          <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="group flex justify-between items-center text-sm text-slate-700 bg-slate-50 border border-slate-100 px-3 py-2.5 rounded-xl hover:bg-slate-100 transition-all cursor-grab active:cursor-grabbing">
                                              <div className="flex-1 break-all font-medium">{editTarget?.id === m.id && editTarget?.type === 'MEMO' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(m.id, m.content, 'MEMO')} className="cursor-text block">{m.content}</span> )}</div>
                                              <button onClick={() => deleteMemo(m.id)} className="text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                          </div>
                                      )}
                                  </Draggable>
                              ))}
                              {provided.placeholder}
                              <input className="w-full bg-transparent border border-slate-100 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-slate-300 placeholder-slate-300 mt-2" placeholder="输入笔记..." value={newMemoContent} onChange={e => setNewMemoContent(e.target.value)} onKeyDown={e => e.key === "Enter" && addMemo()} />
                          </div>
                      )}
                  </Droppable>
              )}
            </div>
          </div>

          {/* --- Right Column: AI Chat --- */}
          <div className="flex flex-col h-full">
              <div className="bg-[#1C1C22] rounded-3xl shadow-xl flex flex-col h-full min-h-[600px] overflow-hidden border border-[#2c2c35]">
                  <div className="p-4 border-b border-white/5 flex items-center justify-between z-10">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden">
                              <img src="/avatar.jpg" alt="小小璐" className="w-full h-full object-cover" />
                          </div>
                          <div>
                              <div className="font-bold text-white text-sm">小小璐</div>
                              <div className="text-[10px] text-slate-400">正在陪你学习...</div>
                          </div>
                      </div>
                      <button className="text-slate-500 hover:text-white transition-colors">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                      </button>
                  </div>

                  <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar relative z-10 scroll-smooth">
                      {messages.map(m => (
                          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                              {m.role === 'user' ? (
                                  !m.content.startsWith('[系统事件]') && (
                                      <div className="bg-[#3B3C4F] text-white px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm max-w-[85%] leading-relaxed">{m.content}</div>
                                  )
                              ) : (
                                  <div className="bg-[#262730] text-slate-200 px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm max-w-[85%] leading-relaxed border border-white/5">
                                      {m.content}
                                  </div>
                              )}
                          </div>
                      ))}
                  </div>

                  <form onSubmit={handleSubmit} className="p-3 border-t border-white/5 relative z-10">
                      <div className="relative">
                          <input 
                              className="w-full bg-[#262730] border-none rounded-2xl pl-4 pr-10 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-slate-500 transition-all placeholder-slate-500"
                              value={input} 
                              onChange={handleInputChange} 
                              placeholder="请键入对小小璐说..." 
                          />
                          <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                          </button>
                      </div>
                  </form>
              </div>
          </div>
        </div>

        {/* --- Bottom Row: Board --- */}
        <section className="max-w-[1400px] mx-auto w-full pt-4 pb-10">
          <div className="bg-white rounded-3xl shadow-sm p-6">
              <header className="flex items-center gap-3 mb-6">
                  <h2 className="text-xl font-bold text-slate-800">长期备考看板</h2>
                  <span className="text-sm font-medium text-slate-400">Subject Progress</span>
              </header>
              {isBrowserReady && (
                  <Droppable droppableId="board" type="BOARD_COLUMN" direction="horizontal">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar items-start min-h-[300px]">
                              {boardColumns.map((col, index) => {
                                  const items = groupedBoardItems.get(col.id) || [];
                                  return (
                                      <Draggable key={col.id} draggableId={col.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className="min-w-[260px] w-[260px] bg-slate-50 border border-slate-100 rounded-2xl flex flex-col max-h-[400px]">
                                                  <div {...provided.dragHandleProps} className="p-4 pb-2 flex justify-between items-center cursor-grab active:cursor-grabbing">
                                                      <h3 className="font-bold text-slate-700 text-sm">{editTarget?.id === col.id && editTarget?.type === 'COL' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(col.id, col.title, 'COL')} className="cursor-text">{col.title}</span> )}</h3>
                                                      <button onClick={() => deleteBoardColumn(col.id)} className="text-slate-300 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                                  </div>
                                                  <Droppable droppableId={col.id} type="BOARD_ITEM">
                                                      {(provided) => (
                                                          <div {...provided.droppableProps} ref={provided.innerRef} className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar min-h-[50px]">
                                                              {items.map((item, idx) => (
                                                                  <Draggable key={item.id} draggableId={item.id} index={idx}>
                                                                      {(provided) => (
                                                                          <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`group flex items-start gap-2 p-2 rounded-xl bg-white border border-slate-100 shadow-sm transition-all cursor-grab active:cursor-grabbing ${item.completed ? "opacity-60" : ""}`}>
                                                                              <div onClick={() => handleToggleBoardItemWithAI(item)} className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center cursor-pointer flex-shrink-0 ${item.completed ? "bg-slate-200 border-slate-200" : "border-slate-300"}`}>{item.completed && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}</div>
                                                                              <span className={`text-xs leading-tight break-all flex-1 ${item.completed ? "text-slate-400 line-through" : "text-slate-700 font-medium"}`}>{editTarget?.id === item.id && editTarget?.type === 'ITEM' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(item.id, item.content, 'ITEM')} className="cursor-text block w-full">{item.content}</span> )}</span>
                                                                              <button onClick={() => deleteBoardItem(item.id)} className="text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                                                          </div>
                                                                      )}
                                                                  </Draggable>
                                                              ))}
                                                              {provided.placeholder}
                                                          </div>
                                                      )}
                                                  </Droppable>
                                                  <div className="p-2 border-t border-slate-100 flex gap-2">
                                                      <input className="flex-1 bg-white border-none rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-slate-200 placeholder-slate-400" placeholder="添加项目..." value={newItemText[col.id] || ""} onChange={e => setNewItemText({...newItemText, [col.id]: e.target.value})} onKeyDown={e => e.key === "Enter" && addBoardItem(col.id)} />
                                                  </div>
                                              </div>
                                          )}
                                      </Draggable>
                                  );
                              })}
                              {provided.placeholder}
                              <div className="min-w-[260px] h-[50px] bg-slate-50 border border-slate-200 border-dashed rounded-2xl flex items-center justify-center gap-2 p-2 hover:border-slate-300 transition-all group">
                                  <input className="bg-transparent text-sm outline-none placeholder-slate-400 font-medium text-slate-600 w-full px-2" placeholder="+ 新建列表" value={newColumnTitle} onChange={e => setNewColumnTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && addBoardColumn()} />
                              </div>
                          </div>
                      )}
                  </Droppable>
              )}
          </div>
        </section>
      </main>
    </div>
    </DragDropContext>
  );
}
