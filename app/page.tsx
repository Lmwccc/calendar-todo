"use client";

import { useEffectEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  isSameMonth,
  isSameDay,
  differenceInDays,
  parseISO,
} from "date-fns";
import { zhCN } from "date-fns/locale";
import { supabase } from "@/lib/supabaseClient";
import { Solar, Lunar } from "lunar-javascript";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { saved } from "@/lib/mutations";
import AuthGate from "@/components/AuthGate";
import type { Session } from "@supabase/supabase-js";

import Sidebar from "@/components/Sidebar";
import DailySchedule from "@/components/DailySchedule";

type TodoColor = "red" | "orange" | "blue" | "green";
type Todo = { id: string; user_id: string; day: string; text: string; completed: boolean; inserted_at: string; position: number; color?: TodoColor | null; is_auto_scheduled?: boolean | null; linked_board_item_id?: string | null; };
type Countdown = { id: string; user_id: string; title: string; target_date: string; inserted_at: string; position: number; };
type Memo = { id: string; user_id: string; content: string; inserted_at: string; position: number; };
type BoardColumn = { id: string; user_id: string; title: string; position: number; created_at: string; };
type BoardItem = { id: string; user_id: string; column_id: string; content: string; completed: boolean; position: number; created_at: string; };
type EditTarget = { id: string, type: 'TODO' | 'COUNTDOWN' | 'COL' | 'ITEM' };
type ToastState = { tone: "success" | "error"; message: string } | null;
type MemoToolbarState = { visible: boolean; top: number; left: number };

const SCHEDULED_COURSE_RECORD_FILTER = "is_auto_scheduled.eq.true,linked_board_item_id.not.is.null";

function isScheduledCourseRecord(record: { is_auto_scheduled?: boolean | null; linked_board_item_id?: string | null }) {
  return Boolean(record.is_auto_scheduled || record.linked_board_item_id);
}

const MEMO_TOOLBAR_BUTTONS = [
  { key: "bold", label: "加粗", command: "bold" },
  { key: "italic", label: "倾斜", command: "italic" },
  { key: "underline", label: "下划线", command: "underline" },
  { key: "heading", label: "小标题", command: "formatBlock", value: "h3" },
  { key: "list", label: "列表", command: "insertUnorderedList" },
] as const;

const DEFAULT_TODO_COLOR: TodoColor = "blue";
const TODO_COLOR_OPTIONS: Array<{ value: TodoColor; label: string; description: string }> = [
  { value: "red", label: "红色", description: "高优先级" },
  { value: "orange", label: "橙色", description: "重要" },
  { value: "blue", label: "蓝色", description: "常规" },
  { value: "green", label: "绿色", description: "轻量" },
];
const TODO_COLOR_STYLES: Record<
  TodoColor,
  {
    dot: string;
    picker: string;
    pickerActive: string;
    calendar: string;
    calendarDone: string;
  }
> = {
  red: {
    dot: "bg-rose-500",
    picker: "border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
    pickerActive: "border-rose-500 bg-rose-50 text-rose-700 shadow-sm",
    calendar: "border border-rose-200 bg-rose-50 text-rose-700",
    calendarDone: "border border-rose-100 bg-rose-50/60 text-rose-300 line-through",
  },
  orange: {
    dot: "bg-amber-500",
    picker: "border-amber-200 bg-white text-amber-700 hover:bg-amber-50",
    pickerActive: "border-amber-500 bg-amber-50 text-amber-800 shadow-sm",
    calendar: "border border-amber-200 bg-amber-50 text-amber-700",
    calendarDone: "border border-amber-100 bg-amber-50/60 text-amber-300 line-through",
  },
  blue: {
    dot: "bg-blue-500",
    picker: "border-blue-200 bg-white text-blue-600 hover:bg-blue-50",
    pickerActive: "border-blue-500 bg-blue-50 text-blue-700 shadow-sm",
    calendar: "border border-blue-200 bg-[#F0F5FF] text-[#638DFE]",
    calendarDone: "border border-blue-100 bg-blue-50/60 text-blue-300 line-through",
  },
  green: {
    dot: "bg-emerald-500",
    picker: "border-emerald-200 bg-white text-emerald-600 hover:bg-emerald-50",
    pickerActive: "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm",
    calendar: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    calendarDone: "border border-emerald-100 bg-emerald-50/60 text-emerald-300 line-through",
  },
};

function getTodoColor(color?: TodoColor | null) {
  return color && color in TODO_COLOR_STYLES ? color : DEFAULT_TODO_COLOR;
}

function escapeMemoHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function memoLooksLikeHtml(content: string) {
  return /<\/?[a-z][\s\S]*>/i.test(content);
}

function convertPlainTextToMemoHtml(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  return normalized
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = paragraph
        .split("\n")
        .map((line) => escapeMemoHtml(line))
        .join("<br>");
      return `<p>${lines || "<br>"}</p>`;
    })
    .join("");
}

function getMemoTextContent(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";
  if (!memoLooksLikeHtml(normalized)) return normalized;

  if (typeof window === "undefined") {
    return normalized
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h3|h4|li|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${normalized}</div>`, "text/html");
  return doc.body.textContent?.replace(/\n{3,}/g, "\n\n").trim() ?? "";
}

function isMemoDocumentEmpty(content: string) {
  return getMemoTextContent(content).trim().length === 0;
}

function normalizeMemoHtml(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const baseHtml = memoLooksLikeHtml(normalized) ? normalized : convertPlainTextToMemoHtml(normalized);
  if (typeof window === "undefined") {
    return isMemoDocumentEmpty(baseHtml) ? "" : baseHtml;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${baseHtml}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  if (!root) return "";

  const serializeChildren = (node: Node): string => Array.from(node.childNodes).map(serializeNode).join("");

  const serializeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeMemoHtml(node.textContent || "");
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return "";
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toUpperCase();

    if (tagName === "BR") {
      return "<br>";
    }

    if (tagName === "DIV") {
      const inner = serializeChildren(element).trim();
      return inner ? `<p>${inner}</p>` : "";
    }

    if (tagName === "B" || tagName === "STRONG") {
      const inner = serializeChildren(element);
      return inner ? `<strong>${inner}</strong>` : "";
    }

    if (tagName === "I" || tagName === "EM") {
      const inner = serializeChildren(element);
      return inner ? `<em>${inner}</em>` : "";
    }

    if (tagName === "U") {
      const inner = serializeChildren(element);
      return inner ? `<u>${inner}</u>` : "";
    }

    if (tagName === "P" || tagName === "H3" || tagName === "H4" || tagName === "BLOCKQUOTE") {
      const inner = serializeChildren(element).trim();
      if (!inner) return "";
      const safeTag = tagName.toLowerCase();
      return `<${safeTag}>${inner}</${safeTag}>`;
    }

    if (tagName === "UL" || tagName === "OL") {
      const items = Array.from(element.children)
        .filter((child) => child.tagName.toUpperCase() === "LI")
        .map((child) => serializeNode(child))
        .join("");
      if (!items) return "";
      const safeTag = tagName.toLowerCase();
      return `<${safeTag}>${items}</${safeTag}>`;
    }

    if (tagName === "LI") {
      const inner = serializeChildren(element).trim();
      return `<li>${inner || "<br>"}</li>`;
    }

    return serializeChildren(element);
  };

  const cleaned = serializeChildren(root)
    .replace(/(?:<p><\/p>)+/g, "")
    .replace(/(?:<p><br><\/p>){3,}/g, "<p><br></p><p><br></p>")
    .trim();

  return isMemoDocumentEmpty(cleaned) ? "" : cleaned;
}

function composeMemoDocument(memos: Memo[]) {
  return memos
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((memo) => normalizeMemoHtml(memo.content))
    .filter((content) => content.length > 0)
    .join("<p><br></p>");
}

export default function Page() {
  return <AuthGate>{session => <Workspace key={session.user.id} session={session} />}</AuthGate>;
}

function Workspace({ session }: { session: Session }) {


  // --- Data State ---
  const [todos, setTodos] = useState<Todo[]>([]);
  const [currentMonthAutoTodos, setCurrentMonthAutoTodos] = useState<Todo[]>([]);
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [memos, setMemos] = useState<Memo[]>([]);
  const [boardColumns, setBoardColumns] = useState<BoardColumn[]>([]);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
    
  // --- UI State ---
  const [today, setToday] = useState(() => new Date());
  const [monthCursor, setMonthCursor] = useState(today);
  const [selectedDay, setSelectedDay] = useState(() => format(today, "yyyy-MM-dd"));
  const [newTodoText, setNewTodoText] = useState("");
  const [newTodoColor, setNewTodoColor] = useState<TodoColor>(DEFAULT_TODO_COLOR);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editText, setEditText] = useState("");
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState(() => format(addDays(today, 30), "yyyy-MM-dd"));
  const [memoReady, setMemoReady] = useState(false);
  const [memoDraft, setMemoDraft] = useState("");
  const [memoSaveState, setMemoSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [memoToolbar, setMemoToolbar] = useState<MemoToolbarState>({ visible: false, top: 12, left: 24 });
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [newItemText, setNewItemText] = useState<{ [key: string]: string }>({});    
    
  // --- Refs ---
  const todayCellRef = useRef<HTMLDivElement | null>(null);
  const memoEditorRef = useRef<HTMLDivElement | null>(null);
  const memoEditorShellRef = useRef<HTMLDivElement | null>(null);
  const memoToolbarRef = useRef<HTMLDivElement | null>(null);
  const lastTodayKeyRef = useRef(selectedDay);
    
  // --- Loading States ---
  const [boardReady, setBoardReady] = useState(false);
  const [isAutoScheduling, setIsAutoScheduling] = useState(false);
  const [isClearingAutoSchedule, setIsClearingAutoSchedule] = useState(false);
  const [scheduleRefreshToken, setScheduleRefreshToken] = useState(0);
  const [toast, setToast] = useState<ToastState>(null);


  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Load the editor once per account. Calendar refreshes must not replace a draft.
  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("memos").select("*")
        .eq("user_id", session.user.id).order("position");
      if (!active) return;
      if (error) {
        setToast({ message: "备忘录未加载，请刷新后重试。", tone: "error" });
        return;
      }
      const content = composeMemoDocument(data);
      setMemos(data);
      setMemoDraft(content);
      if (memoEditorRef.current) memoEditorRef.current.innerHTML = content;
      setMemoReady(true);
    }
    void load();
    return () => { active = false; };
  }, [session.user.id]);

  useEffect(() => {

    const closeMemoToolbar = () => {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (memoEditorShellRef.current?.contains(event.target as Node)) return;
      closeMemoToolbar();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMemoToolbar();
    };

    window.addEventListener("resize", closeMemoToolbar);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", closeMemoToolbar);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // --- Initialization ---
  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!today) return;

    const todayKey = format(today, "yyyy-MM-dd");
    const previousTodayKey = lastTodayKeyRef.current;
    if (!previousTodayKey) {
      lastTodayKeyRef.current = todayKey;
      return;
    }

    if (todayKey === previousTodayKey) return;

    const shouldFollowToday = selectedDay === previousTodayKey;
    setSelectedDay((current) => (current === previousTodayKey ? todayKey : current));
    setMonthCursor((current) => {
      if (!current) return today;
      const currentMonthKey = format(current, "yyyy-MM");
      const previousMonthKey = previousTodayKey.slice(0, 7);
      return shouldFollowToday && currentMonthKey === previousMonthKey ? today : current;
    });
    lastTodayKeyRef.current = todayKey;
  }, [today, selectedDay]);

  const getHolidayLabel = (d: Date) => {
    const solar = Solar.fromDate(d);
    const lunar = Lunar.fromDate(d);
    const lunarFestivals = lunar.getFestivals();
    for (const f of lunarFestivals) { if (f) return f; }
    const solarFestivals = solar.getFestivals();
    for (const f of solarFestivals) { if (f) return f; }
    const jieqi = lunar.getJieQi(); if (jieqi) return jieqi; return null;
  };

  useEffect(() => {
    if (!session?.user?.id || !monthCursor) return;
    const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const start = format(startObj, "yyyy-MM-dd");
    const end = format(endObj, "yyyy-MM-dd");
    const projectionMonthBase = today ?? new Date();
    const projectionMonthStart = format(startOfMonth(projectionMonthBase), "yyyy-MM-dd");
    const projectionMonthEnd = format(endOfMonth(projectionMonthBase), "yyyy-MM-dd");

    let active = true;
    async function loadCalendar() {
      const [tasks, projection, counters, columns, items] = await Promise.all([
        supabase.from("todos").select("*").eq("user_id", session.user.id).gte("day", start).lte("day", end).order('position'),
        supabase.from("todos").select("*").eq("user_id", session.user.id).or(SCHEDULED_COURSE_RECORD_FILTER).gte("day", projectionMonthStart).lte("day", projectionMonthEnd).order('position'),
        supabase.from("countdowns").select("*").eq("user_id", session.user.id).order("position"),
        supabase.from("board_columns").select("*").eq("user_id", session.user.id).order("position"),
        supabase.from("board_items").select("*").eq("user_id", session.user.id).order("position"),
      ]);
      if (!active) return;
      setBoardReady(Boolean(columns.data && items.data));
      if (tasks.data) setTodos(tasks.data);
      if (projection.data) setCurrentMonthAutoTodos(projection.data);
      if (counters.data) setCountdowns(counters.data);
      if (columns.data) setBoardColumns(columns.data);
      if (items.data) setBoardItems(items.data);
      if ([tasks, projection, counters, columns, items].some(row => row.error)) {
        setToast({ message: "部分数据加载失败，请刷新重试。", tone: "error" });
      }
    }
    void loadCalendar();
    return () => { active = false; };
  }, [session?.user?.id, monthCursor, today, scheduleRefreshToken]);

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

  const boardColumnStats = useMemo(() => {
    const map = new Map<string, { total: number; completed: number; pending: number }>();
    boardColumns.forEach((col) => map.set(col.id, { total: 0, completed: 0, pending: 0 }));
    boardItems.forEach((item) => {
      const current = map.get(item.column_id);
      if (!current) return;
      current.total += 1;
      if (item.completed) current.completed += 1;
      else current.pending += 1;
    });
    return map;
  }, [boardColumns, boardItems]);

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
  };

  const syncMemoDraftFromEditor = () => {
    if (!memoEditorRef.current) return;
    const normalized = normalizeMemoHtml(memoEditorRef.current.innerHTML);
    setMemoDraft(normalized);
    setMemoSaveState(state => state === "saving" ? state : "idle");
  };

  const openMemoToolbarAtSelection = (clientX: number, clientY: number) => {
    const editor = memoEditorRef.current;
    const shell = memoEditorShellRef.current;
    const selection = window.getSelection();

    if (!editor || !shell || !selection || selection.rangeCount === 0 || selection.isCollapsed) {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
      return false;
    }

    const range = selection.getRangeAt(0);
    const commonAncestor = range.commonAncestorContainer;
    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;

    if (
      !editor.contains(commonAncestor) ||
      !anchorNode ||
      !focusNode ||
      !editor.contains(anchorNode) ||
      !editor.contains(focusNode)
    ) {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
      return false;
    }

    const shellRect = shell.getBoundingClientRect();
    const toolbarWidth = memoToolbarRef.current?.offsetWidth ?? 264;
    const left = Math.min(
      Math.max(clientX - shellRect.left - toolbarWidth / 2, 12),
      Math.max(shellRect.width - toolbarWidth - 12, 12)
    );
    const top = Math.min(
      Math.max(clientY - shellRect.top + 12, 12),
      Math.max(shellRect.height - 56, 12)
    );

    setMemoToolbar({ visible: true, top, left });
    return true;
  };

  const applyMemoFormat = (command: string, value?: string) => {
    if (!memoEditorRef.current) return;
    document.execCommand(command, false, value);
    syncMemoDraftFromEditor();
  };

  const clearMemoFormat = () => {
    if (!memoEditorRef.current) return;
    document.execCommand("removeFormat");
    document.execCommand("formatBlock", false, "p");
    syncMemoDraftFromEditor();
  };

  const applyUpdatedTodosToState = (updatedTodos: Todo[]) => {
    if (updatedTodos.length === 0) return;
    const updatedMap = new Map(updatedTodos.map((todo) => [todo.id, todo]));
    setTodos((prev) => prev.map((todo) => updatedMap.get(todo.id) ?? todo));
  };

  const applyUpdatedBoardItemToState = (updatedItem: BoardItem | null) => {
    if (!updatedItem) return;
    setBoardItems((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
  };

  const syncCompletionAcrossLinkedRecords = async ({
    linkedBoardItemId,
    completed,
    day,
  }: {
    linkedBoardItemId?: string | null;
    completed: boolean;
    day?: string | null;
  }) => {
    if (!session?.user?.id || !linkedBoardItemId) return;

    const userId = session.user.id;

    const boardItemUpdate = supabase
      .from("board_items")
      .update({ completed })
      .eq("user_id", userId).eq("id", linkedBoardItemId)
      .select("*")
      .single();

    let todoUpdateQuery = supabase
      .from("todos")
      .update({ completed })
      .eq("user_id", userId)
      .eq("linked_board_item_id", linkedBoardItemId);

    if (day) {
      todoUpdateQuery = todoUpdateQuery.eq("day", day);
    }

    const todoUpdate = todoUpdateQuery.select("*");

    let scheduleQuery = supabase
      .from("daily_schedule_items")
      .select("id, schedule_date")
      .eq("user_id", userId)
      .eq("linked_board_item_id", linkedBoardItemId);

    if (day) {
      scheduleQuery = scheduleQuery.eq("schedule_date", day);
    }

    const [
      { data: updatedBoardItem, error: boardItemError },
      { data: updatedTodos, error: todoUpdateError },
      { data: linkedScheduleItems, error: scheduleQueryError },
    ] =
      await Promise.all([boardItemUpdate, todoUpdate, scheduleQuery]);

    if (boardItemError) throw boardItemError;
    if (todoUpdateError) throw todoUpdateError;
    if (scheduleQueryError) throw scheduleQueryError;

    applyUpdatedBoardItemToState((updatedBoardItem as BoardItem | null) ?? null);
    applyUpdatedTodosToState((updatedTodos as Todo[] | null) ?? []);

    const datedScheduleItems =
      ((linkedScheduleItems as Array<{ id: string; schedule_date: string | null }> | null) ?? []).filter(
        (item) => item.schedule_date
      );

    if (datedScheduleItems.length === 0) return;

    if (completed) {
      const { error } = await supabase.from("daily_schedule_checks").upsert(
        datedScheduleItems.map((item) => ({
          user_id: userId,
          item_id: item.id,
          check_date: item.schedule_date as string,
          completed: true,
        })),
        { onConflict: "user_id,item_id,check_date" }
      );
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("daily_schedule_checks")
        .delete()
        .eq("user_id", userId)
        .in(
          "item_id",
          datedScheduleItems.map((item) => item.id)
        );
      if (error) throw error;
    }

    setScheduleRefreshToken((value) => value + 1);
  };

  const handleScheduleItemCompletionChange = async ({
    scheduleItemId,
    linkedBoardItemId,
    date,
    completed,
  }: {
    scheduleItemId: string;
    linkedBoardItemId: string | null;
    date: string;
    completed: boolean;
  }) => {
    if (!session?.user?.id) return;

    if (linkedBoardItemId) {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId,
        completed,
        day: date,
      });
      return;
    }

    if (completed) {
      const { error } = await supabase.from("daily_schedule_checks").upsert(
        {
          user_id: session.user.id,
          item_id: scheduleItemId,
          check_date: date,
          completed: true,
        },
        { onConflict: "user_id,item_id,check_date" }
      );
      if (error) throw error;
      return;
    }

    const { error } = await supabase
      .from("daily_schedule_checks")
      .delete()
      .eq("user_id", session.user.id)
      .eq("item_id", scheduleItemId)
      .eq("check_date", date);
    if (error) throw error;
  };

  const getFutureStudyDays = (count: number) => {
    if (count <= 0) return [];

    const todayDate = today ?? new Date();
    const days: string[] = [];
    let cursor = addDays(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate()), 1);

    while (days.length < count) {
      if (cursor.getDay() !== 0) {
        days.push(format(cursor, "yyyy-MM-dd"));
      }
      cursor = addDays(cursor, 1);
    }

    return days;
  };

  const buildRoundRobinAssignments = (days: string[], excludedBoardItemIds?: Set<string>) => {
    const excludedIds = excludedBoardItemIds ?? new Set<string>();
    const queues = boardColumns
      .map((column) => ({
        column,
        items: boardItems
          .filter((item) => item.column_id === column.id && !item.completed && !excludedIds.has(item.id))
          .sort((a, b) => a.position - b.position),
      }))
      .filter((queue) => queue.items.length > 0);

    const assignments: Array<{ day: string; course: BoardItem; column: BoardColumn }> = [];
    let pointer = 0;

    for (const day of days) {
      const activeQueues = queues.filter((queue) => queue.items.length > 0);
      if (activeQueues.length === 0) break;

      if (pointer >= activeQueues.length) pointer = 0;
      const currentQueue = activeQueues[pointer];
      const course = currentQueue.items.shift();

      if (course) {
        assignments.push({ day, course, column: currentQueue.column });
      }

      pointer = activeQueues.length <= 1 ? 0 : (pointer + 1) % activeQueues.length;
    }

    return assignments;
  };

  const getAutoScheduledCourseTitle = (rawTitle: string) => {
    const trimmedTitle = rawTitle.trim();
    if (!trimmedTitle) return rawTitle;

    const cleanedTitle = trimmedTitle
      .replace(/^\s*[（(]\d+[)）]\s*/, "")
      .replace(/^\s*[①②③④⑤⑥⑦⑧⑨⑩]\s*/, "")
      .replace(/^\s*第?\d+(?:\.\d+)*(?:课|讲|节|章|集|篇)\s*[-—_:：.、）)]*\s*/u, "")
      .replace(/^\s*[一二三四五六七八九十百千]+\s*(?:课|讲|节|章|集|篇|[-—_:：.、）)])\s*/u, "")
      .replace(/^\s*\d+(?:\.\d+)+\s*[-—_:：.、）)]*\s*/, "")
      .replace(/^\s*\d+\s*[-—_:：.、）)]\s*/, "")
      .replace(/^\s*\d+\s+/u, "")
      .trim();

    return cleanedTitle || trimmedTitle;
  };

  const monthlyProjectionStats = useMemo(() => {
    const scheduledCountByColumn = new Map<string, number>();

    currentMonthAutoTodos
      .filter((todo) => todo.linked_board_item_id)
      .forEach((todo) => {
        const linkedBoardItem = boardItems.find((item) => item.id === todo.linked_board_item_id);
        if (!linkedBoardItem) return;
        scheduledCountByColumn.set(
          linkedBoardItem.column_id,
          (scheduledCountByColumn.get(linkedBoardItem.column_id) ?? 0) + 1
        );
      });

    const projectionByColumn = new Map<string, { scheduledThisMonth: number; expectedRemaining: number }>();
    boardColumns.forEach((column) => {
      const stats = boardColumnStats.get(column.id) || { total: 0, completed: 0, pending: 0 };
      const scheduledThisMonth = scheduledCountByColumn.get(column.id) ?? 0;
      projectionByColumn.set(column.id, {
        scheduledThisMonth,
        expectedRemaining: Math.max(0, stats.pending - scheduledThisMonth),
      });
    });

    return projectionByColumn;
  }, [boardColumns, boardColumnStats, boardItems, currentMonthAutoTodos]);

  // --- Interactions ---

  const handleClearAutoSchedule = async () => {
    if (!session?.user?.id || isClearingAutoSchedule || isAutoScheduling) return;

    const confirmed = window.confirm(
      "确定清空所有自动排课吗？这只会删除带“排课/自动排课”标记的课程，不会删除手动待办和手动日程。"
    );
    if (!confirmed) return;

    setIsClearingAutoSchedule(true);
    try {
      const { error } = await supabase.rpc("calendar_replace_schedule", { after_day: null, lessons: [] });
      if (error) throw error;

      setTodos((current) => current.filter((todo) => !isScheduledCourseRecord(todo)));
      setCurrentMonthAutoTodos([]);
      setScheduleRefreshToken((value) => value + 1);
      showToast("已清空所有自动排课。");
    } catch (error) {
      setScheduleRefreshToken((value) => value + 1);

      const errorMessage =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "清空排课失败，请稍后重试。";
      showToast(errorMessage, "error");
    } finally {
      setIsClearingAutoSchedule(false);
    }
  };

  const handleAutoScheduleMonthVideos = async () => {
    if (!session?.user?.id || isAutoScheduling || isClearingAutoSchedule) return;

    const userId = session.user.id;
    const todayDate = today ?? new Date();
    const todayStr = format(todayDate, "yyyy-MM-dd");
    setIsAutoScheduling(true);

    try {
      const [
        { data: todayAutoTodoRows, error: todayAutoTodoError },
        { data: todayAutoScheduleRows, error: todayAutoScheduleError },
      ] = await Promise.all([
        supabase
          .from("todos")
          .select("linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .eq("day", todayStr),
        supabase
          .from("daily_schedule_items")
          .select("linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .eq("schedule_date", todayStr),
      ]);

      if (todayAutoTodoError) throw todayAutoTodoError;
      if (todayAutoScheduleError) throw todayAutoScheduleError;

      const todayLockedBoardItemIds = new Set<string>(
        [
          ...(((todayAutoTodoRows as Array<{ linked_board_item_id: string | null }> | null) ?? []).map((row) => row.linked_board_item_id)),
          ...(((todayAutoScheduleRows as Array<{ linked_board_item_id: string | null }> | null) ?? []).map((row) => row.linked_board_item_id)),
        ].filter((value): value is string => Boolean(value))
      );

      const remainingTaskCount = boardItems.filter(
        (item) => !item.completed && !todayLockedBoardItemIds.has(item.id)
      ).length;

      const days = getFutureStudyDays(remainingTaskCount);
      const assignments = buildRoundRobinAssignments(days, todayLockedBoardItemIds);
      if (!boardReady || assignments.length !== remainingTaskCount) {
        showToast("没有可安排的学习日，已保留原排课。", "error");
        return;
      }
      const base = Date.now();
      const lessons = assignments.map(({ day, course, column }, idx) => ({
        day, idx, course_id: course.id, pos: base + idx,
        title: getAutoScheduledCourseTitle(course.content),
        note: `自动排课｜${column.title}`,
      }));
      const { error } = await supabase.rpc("calendar_replace_schedule", { after_day: todayStr, lessons });
      if (error) throw error;
      setScheduleRefreshToken(value => value + 1);
      showToast(lessons.length ? `已重新安排今天之后的课程，共 ${lessons.length} 个学习日。` : "今天之后没有待排课程。");
    } catch {
      setScheduleRefreshToken(value => value + 1);
      showToast("排课未能确认，正在重新加载。", "error");
    } finally {
      setIsAutoScheduling(false);
    }
  };

  // --- CRUD ---
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const newPos = new Date().getTime();
    const { data, error } = await supabase
      .from("todos")
      .insert({
        day: selectedDay,
        text: newTodoText.trim(),
        completed: false,
        position: newPos,
        user_id: session.user.id,
        color: newTodoColor,
      })
      .select("*")
      .single();
    if (error) return alert(error.message);
    setTodos((prev) => [...prev, data as Todo]);
    setNewTodoText("");
    setNewTodoColor(DEFAULT_TODO_COLOR);
  }
  async function toggleTodo(t: Todo) {
    const newStatus = !t.completed;
    const { data, error } = await supabase.from("todos").update({ completed: newStatus }).eq("user_id", session.user.id).eq("id", t.id).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x)));

    if (t.linked_board_item_id) {
      try {
        await syncCompletionAcrossLinkedRecords({
          linkedBoardItemId: t.linked_board_item_id,
          completed: newStatus,
          day: t.day,
        });
      } catch (syncError) {
        await syncCompletionAcrossLinkedRecords({
          linkedBoardItemId: t.linked_board_item_id,
          completed: t.completed,
          day: t.day,
        }).catch(() => undefined);
        const message =
          syncError && typeof syncError === "object" && "message" in syncError && typeof syncError.message === "string"
            ? syncError.message
            : "同步完成状态失败，请稍后重试。";
        alert(message);
      }
    }
  }
  async function deleteTodo(t: Todo) { const { error } = await supabase.from("todos").delete().eq("user_id", session.user.id).eq("id", t.id).select("id").single(); if (error) return showToast("删除失败，请重试。", "error"); setTodos((prev) => prev.filter((x) => x.id !== t.id)); }
  async function addCountdown() {
    const title = newCountdownTitle.trim();
    if (!title || !newCountdownDate) return;
    const common = { user_id: session.user.id, position: Date.now() };
    const { data, error } = await supabase.from("countdowns")
      .insert({ ...common, title, target_date: newCountdownDate }).select("*").single();
    if (error) return showToast("倒计时保存失败，请重试。", "error");
    setCountdowns(prev => [...prev, data]);
    setNewCountdownTitle("");
    const task = await supabase.from("todos")
      .insert({ ...common, day: newCountdownDate, text: `倒计时：${title}`, completed: false })
      .select("*").single();
    if (task.error) return showToast("倒计时已保存，但关联待办创建失败。", "error");
    setTodos(prev => [...prev, task.data]);
  }
  async function deleteCountdown(id: string) { const { error } = await supabase.from("countdowns").delete().eq("user_id", session.user.id).eq("id", id).select("id").single(); if (error) return showToast("删除失败，请重试。", "error"); setCountdowns((prev) => prev.filter((x) => x.id !== id)); }
  async function saveMemoDocument(content: string) {
    if (!session?.user?.id) return;

    const normalizedContent = normalizeMemoHtml(content);
    const orderedMemos = [...memos].sort((a, b) => a.position - b.position);
    const primaryMemo = orderedMemos[0];
    const extraMemoIds = orderedMemos.slice(1).map((memo) => memo.id);

    setMemoSaveState("saving");

    if (!normalizedContent || isMemoDocumentEmpty(normalizedContent)) {
      const idsToDelete = orderedMemos.map((memo) => memo.id);
      if (idsToDelete.length > 0) {
        const { error } = await supabase.from("memos").delete().eq("user_id", session.user.id).in("id", idsToDelete);
        if (error) {
          setMemoSaveState("error");
          throw error;
        }
      }
      setMemos([]);
      setMemoSaveState("saved");
      return;
    }

    if (primaryMemo) {
      const { error: updateError } = await supabase
        .from("memos")
        .update({ content: normalizedContent })
        .eq("user_id", session.user.id).eq("id", primaryMemo.id).select("id").single();
      if (updateError) {
        setMemoSaveState("error");
        throw updateError;
      }

      if (extraMemoIds.length > 0) {
        const { error: deleteExtraError } = await supabase.from("memos").delete().eq("user_id", session.user.id).in("id", extraMemoIds);
        if (deleteExtraError) {
          setMemoSaveState("error");
          throw deleteExtraError;
        }
      }

      setMemos([{ ...primaryMemo, content: normalizedContent }]);
      setMemoSaveState("saved");
      return;
    }

    const pos = 1000;
    const { data, error } = await supabase
      .from("memos")
      .insert({ content: normalizedContent, user_id: session.user.id, position: pos })
      .select("*")
      .single();

    if (error) {
      setMemoSaveState("error");
      throw error;
    }

    setMemos([data as Memo]);
    setMemoSaveState("saved");
  }
  const saveDraft = useEffectEvent(async () => {
    try {
      await saveMemoDocument(memoDraft);
    } catch {
      setMemoSaveState("error");
      showToast("备忘录保存失败，草稿已保留。", "error");
    }
  });

  useEffect(() => {
    if (!memoReady || memoSaveState === "saving" || memoSaveState === "error") return;
    if (normalizeMemoHtml(memoDraft) === composeMemoDocument(memos)) return;
    const timer = setTimeout(() => { void saveDraft(); }, 700);
    return () => clearTimeout(timer);
  }, [memoDraft, memos, memoSaveState, memoReady]);

  async function addBoardColumn() { if (!newColumnTitle.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_columns").insert({ title: newColumnTitle.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardColumns(prev => [...prev, data as BoardColumn]); setNewColumnTitle(""); }
  async function deleteBoardColumn(id: string) { if (!confirm("确定删除该列吗？")) return; const { error } = await supabase.from("board_columns").delete().eq("user_id", session.user.id).eq("id", id).select("id").single(); if (error) return showToast("删除失败，请重试。", "error"); { setBoardColumns(prev => prev.filter(c => c.id !== id)); setBoardItems(prev => prev.filter(i => i.column_id !== id)); } }
  async function addBoardItem(columnId: string, textOverride?: string) { const text = textOverride || newItemText[columnId]; if (!text?.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_items").insert({ column_id: columnId, content: text.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardItems(prev => [...prev, data as BoardItem]); if (!textOverride) setNewItemText(prev => ({...prev, [columnId]: ""})); }
  async function toggleBoardItem(item: BoardItem) {
    const newStatus = !item.completed;
    const { data, error } = await supabase.from("board_items").update({ completed: newStatus }).eq("user_id", session.user.id).eq("id", item.id).select("*").single();
    if (error) return alert(error.message);
    setBoardItems(prev => prev.map(i => i.id === item.id ? (data as BoardItem) : i));

    try {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId: item.id,
        completed: newStatus,
      });
    } catch (syncError) {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId: item.id,
        completed: item.completed,
      }).catch(() => undefined);
      const message =
        syncError && typeof syncError === "object" && "message" in syncError && typeof syncError.message === "string"
          ? syncError.message
          : "同步完成状态失败，请稍后重试。";
      alert(message);
    }
  }
  async function deleteBoardItem(id: string) { const { error } = await supabase.from("board_items").delete().eq("user_id", session.user.id).eq("id", id).select("id").single(); if (error) return showToast("删除失败，请重试。", "error"); setBoardItems(prev => prev.filter(i => i.id !== id)); }
  const startEdit = (id: string, text: string, type: EditTarget['type']) => { setEditTarget({ id, type }); setEditText(text); };
  const saveEdit = async () => {
    if (!editTarget || !editText.trim()) { setEditTarget(null); return; }
    const { id, type } = editTarget;
    const text = editText.trim();
    const [table, field] = {
      TODO: ["todos", "text"], COUNTDOWN: ["countdowns", "title"],
      COL: ["board_columns", "title"], ITEM: ["board_items", "content"],
    }[type];
    if (!await saved(supabase.from(table).update({ [field]: text })
      .eq("user_id", session.user.id).eq("id", id).select("id").single())) return;
    switch (type) {
      case "TODO": setTodos(prev => prev.map(i => i.id === id ? { ...i, text } : i)); break;
      case "COUNTDOWN": setCountdowns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); break;
      case "COL": setBoardColumns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); break;
      case "ITEM": setBoardItems(prev => prev.map(i => i.id === id ? { ...i, content: text } : i)); break;
    }
    setEditTarget(current => current === editTarget ? null : current);
  };
  const renderEditInput = () => ( <input autoFocus className="flex-1 bg-blue-50/50 px-2 py-1 rounded outline-none text-slate-700 font-medium min-w-0" value={editText} onChange={(e) => setEditText(e.target.value)} onBlur={saveEdit} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /> );
  
  const getCountdownInfo = (targetDateStr: string, insertedAtStr: string) => { 
      if (!today) return { days: 0, progress: 0, isPast: false }; 
      const now = new Date(); const target = parseISO(targetDateStr); target.setHours(0,0,0,0); const start = parseISO(insertedAtStr); start.setHours(0,0,0,0); 
      const diffDays = differenceInDays(target, new Date(now.getFullYear(), now.getMonth(), now.getDate())); const isPast = diffDays < 0; const daysAbs = Math.abs(diffDays); 
      let progress = 0; if (isPast) progress = 100; else { const total = differenceInDays(target, start); const gone = differenceInDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), start); progress = total<=0 ? 100 : Math.min(100, Math.max(5, (gone/total)*100)); } 
      return { days: daysAbs, progress, isPast }; 
  };
  
  const onDragEnd = async (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;

    if (type === "TODO") {
      const items = Array.from(activeTodos);
      const [moved] = items.splice(source.index, 1);
      items.splice(destination.index, 0, moved);
      const newItems = items.map((i, idx) => ({ ...i, position: idx * 1000 + 1000 }));
      const others = todos.filter((t) => t.day !== selectedDay || t.completed);
      setTodos([...others, ...newItems]);
      const results = await Promise.all(newItems.map(i =>
        supabase.from("todos").update({ position: i.position })
          .eq("user_id", session.user.id).eq("id", i.id).select("id").single()
      ));
      if (results.some(row => row.error)) {
        setTodos(todos);
        showToast("排序未完全保存，正在重新加载。", "error");
        setScheduleRefreshToken(value => value + 1);
      }
    }
  };

  if (!selectedDay || !today || !monthCursor) return null;

  return (
    <DragDropContext onDragEnd={onDragEnd}>
    <div className="flex h-screen bg-[#EAF1FB] overflow-hidden">
      
      <Sidebar />

      <main className="custom-scrollbar relative flex-1 overflow-y-auto px-4 pb-8 pt-4 text-slate-800 md:px-8 md:pb-10 md:pt-8">

        {/* Main Grid: 3 Columns based on image layout */}
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-6 lg:grid-cols-[1.3fr_1fr_350px]">
          
          {/* --- Left Column: Calendar & Countdowns --- */}
          <div className="flex h-full flex-col gap-6">
            {/* Calendar Card */}
            <div className="surface-card flex flex-col rounded-[2rem] p-6 md:p-7">
              <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2">
                  <div>
                    <p className="editorial-kicker mb-2">Calendar</p>
                    <h2 className="text-lg font-bold text-slate-900">{monthCursor ? format(monthCursor, "M yyyy") : "..."}</h2>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() - 1, 1))} className="rounded-full border border-[rgba(148,163,184,0.2)] bg-white/70 px-3 py-1.5 transition hover:border-slate-300 hover:text-slate-900">上一月</button>
                  <button onClick={() => { const n = new Date(); setMonthCursor(n); setSelectedDay(format(n, "yyyy-MM-dd")); }} className="rounded-full bg-slate-900 px-3 py-1.5 text-white shadow-[0_14px_26px_rgba(15,23,42,0.12)] transition hover:-translate-y-0.5 hover:bg-slate-800">今天</button>
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() + 1, 1))} className="rounded-full border border-[rgba(148,163,184,0.2)] bg-white/70 px-3 py-1.5 transition hover:border-slate-300 hover:text-slate-900">下一月</button>
                </div>
              </header>
              
              <div className="grid grid-cols-7 mb-2">
                {["日", "一", "二", "三", "四", "五", "六"].map((w) => (<div key={w} className="text-center text-xs font-medium text-slate-400 pb-2">{w}</div>))}
              </div>
              
              <div className="grid grid-cols-7 gap-1 md:gap-2 flex-1">
                {calendarDays.map((d) => {
                  const key = format(d, "yyyy-MM-dd");
                  const isCurrentMonth = isSameMonth(d, monthCursor!);
                  if (!isCurrentMonth) return <div key={key} className="min-h-[85px] flex justify-center p-2 opacity-30"><span className="text-sm text-slate-400">{format(d, "d")}</span></div>;
                  
                  const isToday = isSameDay(d, today!);
                  const isSelected = key === selectedDay;
                  const holiday = getHolidayLabel(d);
                  const dayTodos = todosByDay.get(key) ?? [];
                  
                  return (
                    <div key={key} ref={isToday ? todayCellRef : null} onClick={() => setSelectedDay(key)} className={`relative rounded-[14px] p-1 transition-all cursor-pointer flex flex-col items-center ${isSelected ? "border border-blue-400" : "border border-transparent hover:bg-slate-50"} min-h-[85px]`}>
                      
                      <span className={`text-sm mt-1 mb-1 ${isToday ? "font-bold text-blue-500" : "text-slate-600"}`}>{format(d, "d")}</span>

                      {holiday && <span className="text-[10px] truncate text-[#FF7D7D] bg-[#FFF0F0] px-1.5 py-[3px] rounded w-11/12 text-center mb-[3px]">{holiday}</span>}

                      <div className="flex flex-col gap-[3px] w-full overflow-hidden items-center">
                          {dayTodos.map(t => {
                              const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                              return (
                                <div key={t.id} className={`w-11/12 truncate rounded-full px-2 py-1 text-center text-[10px] leading-tight transition-all ${t.completed ? colorStyles.calendarDone : colorStyles.calendar}`}>
                                    {t.text}
                                </div>
                              );
                          })}
                      </div>
                      
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Countdowns Card */}
            <div className="surface-card flex flex-1 flex-col rounded-[2rem] p-6 md:p-7">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="editorial-kicker mb-2">Milestones</p>
                  <h3 className="text-lg font-bold text-slate-900">倒计时</h3>
                </div>
                <div className="flex gap-2">
                  <input className="w-24 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-3 py-1.5 text-xs outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" placeholder="标题" value={newCountdownTitle} onChange={e => setNewCountdownTitle(e.target.value)} />
                  <input type="date" className="w-8 cursor-pointer rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-2 py-1.5 text-xs text-transparent outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" style={{color:'transparent'}} value={newCountdownDate} onChange={e => setNewCountdownDate(e.target.value)} title="选择日期" />
                  <button onClick={addCountdown} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 font-bold text-white transition hover:-translate-y-0.5 hover:bg-slate-800">+</button>
                </div>
              </div>
              
                  <Droppable droppableId="countdowns" type="COUNTDOWN">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-5">
                              {countdowns.map((c, index) => {
                                  const { days, progress, isPast } = getCountdownInfo(c.target_date, c.inserted_at);
                                  return (
                                      <Draggable key={c.id} draggableId={c.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="group relative cursor-grab rounded-[1.5rem] border border-[rgba(148,163,184,0.14)] bg-white/75 px-4 py-4 transition hover:-translate-y-0.5 hover:border-[rgba(148,163,184,0.24)] hover:shadow-[0_18px_34px_rgba(148,163,184,0.16)] active:cursor-grabbing">
                                                  <div className="mb-2 flex items-baseline justify-between">
                                                      <div className="text-base font-bold text-slate-900">
                                                          {editTarget?.id === c.id && editTarget?.type === 'COUNTDOWN' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(c.id, c.title, 'COUNTDOWN')} className="cursor-text">{c.title}</span> )}
                                                      </div>
                                                      <div className="text-right">
                                                          <span className={`font-mono text-xl font-bold ${isPast ? "text-slate-500" : "text-slate-900"}`}>{days}</span>
                                                          <span className="text-xs font-medium text-slate-400 ml-1">{isPast ? "已过" : "剩余"}</span>
                                                      </div>
                                                  </div>
                                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                                                      <div className={`h-full rounded-full transition-all duration-1000 ${isPast ? "bg-slate-300" : "bg-blue-400"}`} style={{width: `${progress}%`}}></div>
                                                  </div>
                                                  <button onClick={(e) => {e.stopPropagation(); deleteCountdown(c.id)}} className="absolute right-4 top-3 flex h-7 w-7 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100" onPointerDown={e => e.stopPropagation()}><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}
                                      </Draggable>
                                  )
                              })}
                              {provided.placeholder}
                          </div>
                      )}
                  </Droppable>

            </div>
          </div>

          {/* --- Middle Column: Todos & Memos --- */}
          <div className="flex flex-col gap-6 h-full">
            {/* Todos Card */}
            <div className="surface-card flex max-h-[500px] flex-1 flex-col rounded-[2rem] p-6 md:p-7">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-bold text-lg text-slate-800">{format(parseISO(selectedDay), "M/d", { locale: zhCN })} 待办事项</h3>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleClearAutoSchedule}
                    disabled={isAutoScheduling || isClearingAutoSchedule}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      isAutoScheduling || isClearingAutoSchedule
                        ? "cursor-not-allowed bg-slate-200 text-slate-500"
                        : "bg-rose-50 text-rose-600 hover:bg-rose-100"
                    }`}
                  >
                    {isClearingAutoSchedule ? "清空中..." : "清空排课"}
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoScheduleMonthVideos}
                    disabled={!boardReady || isAutoScheduling || isClearingAutoSchedule}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      isAutoScheduling || isClearingAutoSchedule
                        ? "cursor-not-allowed bg-slate-200 text-slate-500"
                        : "bg-[#EEF4FF] text-[#2E5BFF] hover:bg-[#E2ECFF]"
                    }`}
                  >
                    {isAutoScheduling ? "排课中..." : "一键排完全部视频课"}
                  </button>
                </div>
              </div>
              
              <div className="mb-5 space-y-3">
                <div className="flex gap-2">
                  <input className="flex-1 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-4 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" placeholder="添加待办" value={newTodoText} onChange={e => setNewTodoText(e.target.value)} onKeyDown={e => e.key === "Enter" && addTodo()} />
                  <button onClick={addTodo} className="rounded-full bg-slate-900 px-5 py-2.5 text-sm text-white transition hover:-translate-y-0.5 hover:bg-slate-800">添加</button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">颜色</span>
                  {TODO_COLOR_OPTIONS.map((option) => {
                    const colorStyles = TODO_COLOR_STYLES[option.value];
                    const isActive = newTodoColor === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        title={option.description}
                        onClick={() => setNewTodoColor(option.value)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${isActive ? colorStyles.pickerActive : colorStyles.picker}`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${colorStyles.dot}`} />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 overflow-y-auto custom-scrollbar pr-1 flex-1">
                      <Droppable droppableId="active-todos" type="TODO">
                          {(provided) => (
                              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                                  {activeTodos.map((t, index) => (
                                      <Draggable key={t.id} draggableId={t.id} index={index}>
                                          {(provided, snapshot) => {
                                              const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                                              return (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className={`group flex items-center rounded-[1.25rem] border border-transparent p-3 transition-all ${snapshot.isDragging ? "rotate-1 border-[rgba(148,163,184,0.18)] bg-white shadow-[0_24px_40px_rgba(148,163,184,0.22)]" : "hover:border-[rgba(148,163,184,0.18)] hover:bg-white/80"}`}>
                                                  <div {...provided.dragHandleProps} className="mr-2 cursor-grab opacity-0 transition group-hover:opacity-40"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg></div>
                                                  <div className="flex items-center gap-3 flex-1">
                                                      <div className="w-4 h-4 rounded border border-slate-300 hover:border-black cursor-pointer flex-shrink-0" onClick={() => toggleTodo(t)} />
                                                      {editTarget?.id === t.id && editTarget?.type === 'TODO' ? renderEditInput() : (
                                                        <div className="flex min-w-0 items-center gap-2 w-full">
                                                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorStyles.dot}`} />
                                                          <span onDoubleClick={() => startEdit(t.id, t.text, 'TODO')} className="min-w-0 flex-1 cursor-text truncate text-sm font-medium text-slate-800 select-none">{t.text}</span>
                                                          {t.is_auto_scheduled && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">排课</span>}
                                                        </div>
                                                      )}
                                                  </div>
                                                  <button onClick={() => deleteTodo(t)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-400 group-hover:opacity-100"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}}
                                      </Draggable>
                                  ))}
                                  {provided.placeholder}
                              </div>
                          )}
                      </Droppable>

                  {completedTodos.length > 0 && <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      {completedTodos.map(t => {
                          const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                          return (
                          <div key={t.id} className="flex items-center rounded-[1.1rem] border border-transparent p-3 opacity-60 transition-all hover:border-[rgba(148,163,184,0.14)] hover:bg-white/70 hover:opacity-90">
                              <div className="flex items-center gap-3 flex-1">
                                  <div className="w-4 h-4 rounded border-none bg-slate-200 flex items-center justify-center cursor-pointer" onClick={() => toggleTodo(t)}><svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorStyles.dot}`} />
                                    <span className="text-sm font-medium text-slate-500 line-through truncate">{t.text}</span>
                                    {t.is_auto_scheduled && <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-500">排课</span>}
                                  </div>
                              </div>
                              <button onClick={() => deleteTodo(t)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                          </div>
                      )})}
                  </div>}
              </div>
            </div>

            {/* Memos Card */}
            <div className="surface-card flex min-h-[320px] max-h-[500px] flex-col overflow-hidden rounded-[2rem] p-6 md:p-7">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="editorial-kicker mb-2">Notes</p>
                  <h3 className="text-lg font-bold text-slate-900">备忘录</h3>
                </div>
                <span className="text-xs text-slate-400">
                  {memoSaveState === "saving" ? "保存中..." : memoSaveState === "error" ? <button onClick={() => setMemoSaveState("idle")}>保存失败，点击重试</button> : memoSaveState === "saved" && normalizeMemoHtml(memoDraft) === composeMemoDocument(memos) ? "已保存" : "自动保存"}
                </span>
              </div>
              <div className="surface-card-muted flex-1 min-h-0 rounded-[1.75rem] p-3">
                <div ref={memoEditorShellRef} className="relative h-full min-h-0 overflow-hidden rounded-[1.5rem] bg-white px-5 py-4 shadow-inner shadow-slate-200/70">
                  {memoToolbar.visible && (
                    <div
                      ref={memoToolbarRef}
                      className="absolute z-20 flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/95 px-2 py-2 shadow-lg shadow-slate-200/70 backdrop-blur"
                      style={{ top: memoToolbar.top, left: memoToolbar.left }}
                    >
                      {MEMO_TOOLBAR_BUTTONS.map((button) => (
                        <button
                          key={button.key}
                          type="button"
                          onMouseDown={(event) => {
                            event.preventDefault();
                            applyMemoFormat(button.command, "value" in button ? button.value : undefined);
                          }}
                          className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                          {button.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          clearMemoFormat();
                        }}
                        className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        清除
                      </button>
                    </div>
                  )}
                  {!memoDraft && (
                    <div className="pointer-events-none absolute inset-x-5 top-4 whitespace-pre-line text-sm leading-7 text-slate-300">
                      {"在这里随意记录想法、计划、灵感。\n\n支持直接换行。选中文字后右键可打开格式工具。"}
                    </div>
                  )}
                  <div
                    ref={memoEditorRef}
                    contentEditable={memoReady}
                    suppressContentEditableWarning
                    className="h-full min-h-[220px] max-h-full overflow-y-auto pr-1 text-sm leading-7 text-slate-700 outline-none custom-scrollbar [&_blockquote]:border-l-2 [&_blockquote]:border-slate-200 [&_blockquote]:pl-4 [&_h3]:mb-3 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:min-h-[1.75rem] [&_p]:whitespace-pre-wrap [&_strong]:font-semibold [&_ul]:ml-1"
                    onInput={syncMemoDraftFromEditor}
                    onBlur={syncMemoDraftFromEditor}
                    onContextMenu={(event) => {
                      const opened = openMemoToolbarAtSelection(event.clientX, event.clientY);
                      if (opened) event.preventDefault();
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col h-full">
            <DailySchedule
              userId={session.user.id}
              date={selectedDay}
              refreshToken={scheduleRefreshToken}
              onToggleLinkedCompletion={handleScheduleItemCompletionChange}
            />
          </div>
        </div>

        {/* --- Bottom Row: Board --- */}
        <section className="mx-auto w-full max-w-[1400px] pb-10 pt-2">
          <div className="surface-card rounded-[2rem] p-6 md:p-7">
              <header className="flex items-center gap-3 mb-6">
                  <div>
                    <p className="editorial-kicker mb-2">Roadmap</p>
                    <h2 className="text-xl font-bold text-slate-900">长期看板</h2>
                  </div>
                  <span className="text-sm font-medium text-slate-400">项目进度</span>
              </header>
                  <Droppable droppableId="board" type="BOARD_COLUMN" direction="horizontal">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="custom-scrollbar flex min-h-[300px] items-start gap-4 overflow-x-auto pb-4">
                              {boardColumns.map((col, index) => {
                                  const items = groupedBoardItems.get(col.id) || [];
                                  const stats = boardColumnStats.get(col.id) || { total: 0, completed: 0, pending: 0 };
                                  const projection = monthlyProjectionStats.get(col.id) || { scheduledThisMonth: 0, expectedRemaining: stats.pending };
                                  const progressPercent = stats.total === 0 ? 0 : (stats.completed / stats.total) * 100;
                                  return (
                                      <Draggable key={col.id} draggableId={col.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className="surface-card-muted flex max-h-[400px] min-w-[260px] w-[260px] flex-col rounded-[1.75rem]">
                                                  <div {...provided.dragHandleProps} className="flex cursor-grab items-start justify-between gap-3 p-4 pb-3 active:cursor-grabbing">
                                                      <div className="min-w-0 flex-1">
                                                          <h3 className="text-sm font-bold text-slate-800">{editTarget?.id === col.id && editTarget?.type === 'COL' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(col.id, col.title, 'COL')} className="cursor-text">{col.title}</span> )}</h3>
                                                          <div className="mt-3 rounded-[1.25rem] border border-white/80 bg-white/85 px-3 py-2 shadow-sm">
                                                              <div className="flex items-baseline justify-between gap-3">
                                                                  <span className="text-[11px] font-medium text-slate-500">完成进度</span>
                                                                  <span className="text-sm font-bold text-slate-700">{stats.completed}/{stats.total}</span>
                                                              </div>
                                                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                                                                  <div
                                                                      className="h-full rounded-full bg-slate-700 transition-all duration-300"
                                                                      style={{ width: `${progressPercent}%` }}
                                                                  />
                                                              </div>
                                                              <div className="mt-2 flex items-center justify-between text-[11px] font-medium">
                                                                  <span className="text-emerald-600">已完成 {stats.completed}</span>
                                                                  <span className="text-amber-600">未完成 {stats.pending}</span>
                                                              </div>
                                                              <div className="mt-2 rounded-[1rem] bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                                                                  <div className="flex items-center justify-between gap-3">
                                                                      <span>本月预计学习 {projection.scheduledThisMonth} 节</span>
                                                                      <span className="font-semibold text-slate-700">月底预计剩余 {projection.expectedRemaining} 节</span>
                                                                  </div>
                                                              </div>
                                                          </div>
                                                      </div>
                                                      <button onClick={() => deleteBoardColumn(col.id)} className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                                  </div>
                                                  <Droppable droppableId={col.id} type="BOARD_ITEM">
                                                      {(provided) => (
                                                          <div {...provided.droppableProps} ref={provided.innerRef} className="custom-scrollbar min-h-[50px] flex-1 space-y-2 overflow-y-auto p-3">
                                                              {items.map((item, idx) => (
                                                                  <Draggable key={item.id} draggableId={item.id} index={idx}>
                                                                      {(provided) => (
                                                                          <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`group flex cursor-grab items-start gap-2 rounded-[1rem] border border-slate-100 bg-white px-3 py-3 shadow-sm transition-all active:cursor-grabbing ${item.completed ? "opacity-60" : "hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(148,163,184,0.16)]"}`}>
                                                                              <div onClick={() => toggleBoardItem(item)} className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center cursor-pointer flex-shrink-0 ${item.completed ? "bg-slate-200 border-slate-200" : "border-slate-300"}`}>{item.completed && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}</div>
                                                                              <span className={`text-xs leading-tight break-all flex-1 ${item.completed ? "text-slate-400 line-through" : "text-slate-700 font-medium"}`}>{editTarget?.id === item.id && editTarget?.type === 'ITEM' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(item.id, item.content, 'ITEM')} className="cursor-text block w-full">{item.content}</span> )}</span>
                                                                              <button onClick={() => deleteBoardItem(item.id)} className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-400 group-hover:opacity-100"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                                                          </div>
                                                                      )}
                                                                  </Draggable>
                                                              ))}
                                                              {provided.placeholder}
                                                          </div>
                                                      )}
                                                  </Droppable>
                                                  <div className="flex gap-2 border-t border-slate-100 p-3">
                                                      <input className="flex-1 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/90 px-3 py-2 text-xs outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 placeholder-slate-400" placeholder="添加任务" value={newItemText[col.id] || ""} onChange={e => setNewItemText({...newItemText, [col.id]: e.target.value})} onKeyDown={e => e.key === "Enter" && addBoardItem(col.id)} />
                                                  </div>
                                              </div>
                                          )}
                                      </Draggable>
                                  );
                              })}
                              {provided.placeholder}
                              <div className="flex h-[56px] min-w-[260px] items-center justify-center gap-2 rounded-[1.75rem] border border-dashed border-slate-300 bg-white/60 p-2 transition-all hover:border-slate-400 hover:bg-white/80 group">
                                  <input className="w-full bg-transparent px-3 text-sm font-medium text-slate-700 outline-none placeholder-slate-400" placeholder="+ 新建列" value={newColumnTitle} onChange={e => setNewColumnTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && addBoardColumn()} />
                              </div>
                          </div>
                      )}
                  </Droppable>

          </div>
        </section>
        {toast && (
          <div className="fixed bottom-6 right-6 z-50">
            <div
              className={`rounded-[1.25rem] px-4 py-3 text-sm font-medium shadow-xl backdrop-blur ${
                toast.tone === "success"
                  ? "bg-slate-900 text-white"
                  : "border border-red-100 bg-red-50 text-red-600"
              }`}
            >
              {toast.message}
            </div>
          </div>
        )}
      </main>
    </div>
    </DragDropContext>
  );
}

