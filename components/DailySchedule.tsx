"use client";

import { saved } from "@/lib/mutations";
import { useCallback, useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { supabase } from "@/lib/supabaseClient";

type SchedulePeriod = "morning" | "afternoon" | "evening";

type ScheduleItem = {
  id: string;
  user_id: string;
  period: SchedulePeriod;
  schedule_date: string | null;
  start_time: string;
  end_time: string;
  title: string;
  note: string | null;
  is_auto_scheduled: boolean | null;
  linked_board_item_id: string | null;
  position: number;
};

type ScheduleCheck = {
  id: string;
  user_id: string;
  item_id: string;
  check_date: string;
  completed: boolean;
};

type FormState = {
  period: SchedulePeriod;
  start_time: string;
  end_time: string;
  title: string;
  note: string;
};

const PERIODS: Array<{ id: SchedulePeriod; label: string }> = [
  { id: "morning", label: "\u4e0a\u5348" },
  { id: "afternoon", label: "\u4e0b\u5348" },
  { id: "evening", label: "\u665a\u4e0a" },
];

const EMPTY_FORM: FormState = {
  period: "morning",
  start_time: "08:00",
  end_time: "09:00",
  title: "",
  note: "",
};

const TEXT = {
  title: "\u6bcf\u65e5\u65e5\u7a0b\u8868",
  today: "\u4eca\u5929",
  addTask: "\u65b0\u589e\u4efb\u52a1",
  add: "\u65b0\u589e",
  markIncomplete: "\u6807\u8bb0\u4e3a\u672a\u5b8c\u6210",
  markComplete: "\u6807\u8bb0\u4e3a\u5df2\u5b8c\u6210",
  edit: "\u7f16\u8f91",
  delete: "\u5220\u9664",
  emptyPeriod: "\u5f53\u524d\u65f6\u6bb5\u6682\u65e0\u4efb\u52a1",
  editScheduleTask: "\u7f16\u8f91\u65e5\u7a0b\u4efb\u52a1",
  createScheduleTask: "\u65b0\u589e\u65e5\u7a0b\u4efb\u52a1",
  period: "\u65f6\u6bb5",
  startTime: "\u5f00\u59cb\u65f6\u95f4",
  endTime: "\u7ed3\u675f\u65f6\u95f4",
  taskTitle: "\u4efb\u52a1\u6807\u9898",
  taskNote: "\u4efb\u52a1\u8bf4\u660e",
  taskTitlePlaceholder: "\u4f8b\u5982\uff1a\u56fe\u63a8\u5237\u9898",
  taskNotePlaceholder: "\u53ef\u9009\uff1a\u8865\u5145\u8fd9\u4e2a\u65f6\u6bb5\u7684\u76ee\u6807\u6216\u5907\u6ce8",
  cancel: "\u53d6\u6d88",
  save: "\u4fdd\u5b58",
} as const;

function sortByPeriodAndPosition(items: ScheduleItem[]) {
  const order = new Map<SchedulePeriod, number>([
    ["morning", 0],
    ["afternoon", 1],
    ["evening", 2],
  ]);
  return [...items].sort((a, b) => {
    const periodDiff = (order.get(a.period) ?? 0) - (order.get(b.period) ?? 0);
    if (periodDiff !== 0) return periodDiff;
    return a.position - b.position;
  });
}

function resolveItemsForDate(items: ScheduleItem[], date: string) {
  const baseItems = items.filter((item) => !item.schedule_date);
  const datedItems = items.filter((item) => item.schedule_date === date);
  const overriddenPeriods = new Set(datedItems.map((item) => item.period));

  return sortByPeriodAndPosition([
    ...baseItems.filter((item) => !overriddenPeriods.has(item.period)),
    ...datedItems,
  ]);
}

function toGrouped(items: ScheduleItem[]) {
  const grouped: Record<SchedulePeriod, ScheduleItem[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };
  for (const item of sortByPeriodAndPosition(items)) {
    grouped[item.period].push(item);
  }
  return grouped;
}

export default function DailySchedule({
  userId,
  date,
  refreshToken,
  onToggleLinkedCompletion,
}: {
  userId: string;
  date: string;
  refreshToken?: number;
  onToggleLinkedCompletion?: (payload: {
    scheduleItemId: string;
    linkedBoardItemId: string | null;
    date: string;
    completed: boolean;
  }) => Promise<void>;
}) {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [checkMap, setCheckMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const grouped = useMemo(() => toGrouped(items), [items]);

  const fetchItems = useCallback(async (signal?: AbortSignal) => {
    const { data, error } = await supabase
      .from("daily_schedule_items")
      .select("*")
      .eq("user_id", userId)
      .order("position", { ascending: true });

    if (signal?.aborted) return;
    if (error) return alert("日程加载失败，请稍后重试。");
    if (data) {
      setItems(resolveItemsForDate(data as ScheduleItem[], date));
    }
  }, [userId, date]);

  const fetchChecks = useCallback(async (signal?: AbortSignal) => {
    const { data, error } = await supabase
      .from("daily_schedule_checks")
      .select("*")
      .eq("user_id", userId)
      .eq("check_date", date)
      .eq("completed", true);

    if (signal?.aborted) return;
    if (error) return alert("日程加载失败，请稍后重试。");
    if (data) {
      const map: Record<string, boolean> = {};
      for (const row of data as ScheduleCheck[]) map[row.item_id] = true;
      setCheckMap(map);
    } else {
      setCheckMap({});
    }
  }, [userId, date]);

  useEffect(() => {
    if (!userId || !date) return;
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      await Promise.all([fetchItems(controller.signal), fetchChecks(controller.signal)]);
      if (!controller.signal.aborted) setLoading(false);
    };
    run();
    return () => {
      controller.abort();
    };
  }, [userId, date, refreshToken, fetchItems, fetchChecks]);

  async function toggleCheck(item: ScheduleItem) {
    const checked = !!checkMap[item.id];
    const nextChecked = !checked;
    setCheckMap((prev) => ({ ...prev, [item.id]: nextChecked }));

    try {
      if (onToggleLinkedCompletion) {
        await onToggleLinkedCompletion({
          scheduleItemId: item.id,
          linkedBoardItemId: item.linked_board_item_id,
          date,
          completed: nextChecked,
        });
        return;
      }

      if (checked) {
        await supabase
          .from("daily_schedule_checks")
          .delete()
          .eq("user_id", userId)
          .eq("item_id", item.id)
          .eq("check_date", date).throwOnError();
        return;
      }

      await supabase.from("daily_schedule_checks").upsert(
        {
          user_id: userId,
          item_id: item.id,
          check_date: date,
          completed: true,
        },
        { onConflict: "user_id,item_id,check_date" }
      ).throwOnError();
    } catch (error) {
      setCheckMap((prev) => ({ ...prev, [item.id]: checked }));
      const message =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "同步完成状态失败，请稍后重试。";
      alert(message);
    }
  }

  function openCreate(period: SchedulePeriod) {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      period,
    });
    setIsModalOpen(true);
  }

  function openEdit(item: ScheduleItem) {
    setEditingId(item.id);
    setForm({
      period: item.period,
      start_time: item.start_time,
      end_time: item.end_time,
      title: item.title,
      note: item.note ?? "",
    });
    setIsModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) return;

    if (editingId) {
      if (!await saved(supabase
        .from("daily_schedule_items")
        .update({
          period: form.period,
          start_time: form.start_time,
          end_time: form.end_time,
          title: form.title.trim(),
          note: form.note.trim() || null,
        })
        .eq("user_id", userId).eq("id", editingId).select("id").single())) return;
    } else {
      const samePeriod = items.filter((item) => item.period === form.period);
      const nextPosition = samePeriod.length > 0 ? Math.max(...samePeriod.map((item) => item.position)) + 1000 : 1000;
      if (!await saved(supabase.from("daily_schedule_items").insert({
        user_id: userId,
        period: form.period,
        schedule_date: null,
        start_time: form.start_time,
        end_time: form.end_time,
        title: form.title.trim(),
        note: form.note.trim() || null,
        is_auto_scheduled: false,
        position: nextPosition,
      }))) return;
    }

    setIsModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await fetchItems();
  }

  async function handleDelete(itemId: string) {
    if (!await saved(supabase.from("daily_schedule_items").delete().eq("user_id", userId).eq("id", itemId).select("id").single())) return;
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    setCheckMap((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }

  async function onDragEnd(result: DropResult) {
    const { source, destination } = result;
    if (!destination) return;

    const sourcePeriod = source.droppableId.replace("period-", "") as SchedulePeriod;
    const destinationPeriod = destination.droppableId.replace("period-", "") as SchedulePeriod;

    if (!sourcePeriod || !destinationPeriod) return;
    if (source.index === destination.index && sourcePeriod === destinationPeriod) return;

    const groups = toGrouped(items);
    const sourceItems = [...groups[sourcePeriod]];
    const destinationItems = sourcePeriod === destinationPeriod ? sourceItems : [...groups[destinationPeriod]];

    const [moved] = sourceItems.splice(source.index, 1);
    if (!moved) return;

    destinationItems.splice(destination.index, 0, {
      ...moved,
      period: destinationPeriod,
    });

    const nextGroups: Record<SchedulePeriod, ScheduleItem[]> = {
      ...groups,
      [sourcePeriod]: sourceItems,
      [destinationPeriod]: destinationItems,
    };

    const nextItems = (["morning", "afternoon", "evening"] as SchedulePeriod[]).flatMap((period) =>
      nextGroups[period].map((item, idx) => ({
        ...item,
        period,
        position: (idx + 1) * 1000,
      }))
    );

    setItems(nextItems);

    const affectedIds = new Set<string>();
    for (const item of nextItems) {
      if (item.period === sourcePeriod || item.period === destinationPeriod || item.id === moved.id) {
        affectedIds.add(item.id);
      }
    }

    const results = await Promise.all(
      nextItems
        .filter((item) => affectedIds.has(item.id))
        .map((item) =>
          supabase
            .from("daily_schedule_items")
            .update({ period: item.period, position: item.position })
            .eq("user_id", userId).eq("id", item.id).select("id").single()
        )
    );
    if (results.some(row => row.error)) {
      setItems(items);
      alert("日程排序未完全保存，将重新加载。");
      await fetchItems();
    }
  }

  return (
    <div className="surface-card flex h-full min-h-[600px] flex-col rounded-[2rem] p-6">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="editorial-kicker mb-3">Daily Rhythm</p>
          <h3 className="text-xl font-bold text-slate-900">{TEXT.title}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {date ? format(parseISO(date), "yyyy-MM-dd") : TEXT.today}
          </p>
        </div>
        <button
          type="button"
          className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(15,23,42,0.16)] transition hover:-translate-y-0.5 hover:bg-slate-800"
          onClick={() => openCreate("morning")}
        >
          {TEXT.addTask}
        </button>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-5">
          {PERIODS.map((period) => (
            <section key={period.id} className="surface-card-muted rounded-[1.6rem] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-slate-900">{period.label}</h4>
                </div>
                <button
                  type="button"
                  className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-white"
                  onClick={() => openCreate(period.id)}
                >
                  + {TEXT.add}
                </button>
              </div>

              <Droppable droppableId={`period-${period.id}`}>
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                    {grouped[period.id].map((item, index) => {
                      const checked = !!checkMap[item.id];
                      return (
                        <Draggable key={item.id} draggableId={item.id} index={index}>
                          {(dragProvided, snapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              className={`group rounded-[1.35rem] border border-white/70 bg-white/90 p-3 transition-all ${
                                snapshot.isDragging
                                  ? "rotate-[0.5deg] shadow-[0_18px_38px_rgba(15,23,42,0.14)]"
                                  : "hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]"
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  {...dragProvided.dragHandleProps}
                                  className="mt-0.5 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                  </svg>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-semibold text-slate-900">
                                      {item.start_time} - {item.end_time} | {item.title}
                                    </p>
                                    {item.is_auto_scheduled && (
                                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                                        自动排课
                                      </span>
                                    )}
                                  </div>
                                  {item.note && <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.note}</p>}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleCheck(item)}
                                  className={`h-6 w-6 flex-shrink-0 rounded-full border-2 transition-all ${
                                    checked
                                      ? "border-emerald-500 bg-emerald-500 text-white"
                                      : "border-slate-300 bg-white hover:border-slate-500"
                                  }`}
                                  title={checked ? TEXT.markIncomplete : TEXT.markComplete}
                                >
                                  {checked && (
                                    <svg className="mx-auto h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </button>
                              </div>

                              <div className="mt-2 flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => openEdit(item)}
                                  className="rounded-full px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                                >
                                  {TEXT.edit}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id)}
                                  className="rounded-full px-2.5 py-1 text-xs text-red-500 hover:bg-red-50"
                                >
                                  {TEXT.delete}
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}

                    {!loading && grouped[period.id].length === 0 && (
                      <div className="rounded-[1.2rem] border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400">
                        {TEXT.emptyPeriod}
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            </section>
          ))}
        </div>
      </DragDropContext>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg space-y-4 rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.2)]">
            <h4 className="text-lg font-bold text-slate-900">{editingId ? TEXT.editScheduleTask : TEXT.createScheduleTask}</h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">{TEXT.period}</label>
                <select
                  className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  value={form.period}
                  onChange={(event) => setForm((prev) => ({ ...prev, period: event.target.value as SchedulePeriod }))}
                >
                  {PERIODS.map((period) => (
                    <option key={period.id} value={period.id}>
                      {period.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">{TEXT.startTime}</label>
                <input
                  type="time"
                  className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  value={form.start_time}
                  onChange={(event) => setForm((prev) => ({ ...prev, start_time: event.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">{TEXT.endTime}</label>
                <input
                  type="time"
                  className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  value={form.end_time}
                  onChange={(event) => setForm((prev) => ({ ...prev, end_time: event.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">{TEXT.taskTitle}</label>
              <input
                className="w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder={TEXT.taskTitlePlaceholder}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">{TEXT.taskNote}</label>
              <textarea
                className="w-full min-h-[90px] resize-none rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                value={form.note}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
                placeholder={TEXT.taskNotePlaceholder}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-700 hover:bg-slate-200"
                onClick={() => setIsModalOpen(false)}
              >
                {TEXT.cancel}
              </button>
              <button
                type="button"
                className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                onClick={handleSave}
              >
                {TEXT.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}









