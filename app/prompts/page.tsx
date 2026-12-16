"use client";

import AuthGate from "@/components/AuthGate";
import type { Session } from "@supabase/supabase-js";
import { saved } from "@/lib/mutations";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/Sidebar";
import { format, parseISO } from "date-fns";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

type PromptItem = { id: string; user_id: string; title: string; content: string; category: string; created_at: string; updated_at: string; position: number; };
type Category = { id: string; user_id: string; page_type: string; name: string; position: number; };

export default function PromptsPage() {
  return <AuthGate>{session => <Workspace key={session.user.id} session={session} />}</AuthGate>;
}

function Workspace({ session }: { session: Session }) {
  const userId = session.user.id;
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"card" | "list">("card");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: "", content: "", category: "" });

  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");


  const fetchData = useCallback(async (signal?: AbortSignal) => {
    const { data: pData } = await supabase.from("prompts").select("*").eq("user_id", userId).order("position", { ascending: false });
    const { data: cData } = await supabase.from("custom_categories").select("*").eq("user_id", userId).eq("page_type", "prompt").order("position", { ascending: false });

    if (signal?.aborted) return;
    if (pData && cData) {
      setPrompts(pData as PromptItem[]);
      let currentCategories = cData as Category[];

      const existingNames = new Set(currentCategories.map(c => c.name));
      const toInsert = Array.from(new Set(pData.map(p => p.category)))
        .filter(name => name && !existingNames.has(name) && name !== "全部")
        .map(name => ({ name, page_type: 'prompt', user_id: userId, position: new Date().getTime() }));

      if (toInsert.length > 0) {
        if (!await saved(supabase.from("custom_categories").insert(toInsert))) return;
        const { data: newCData } = await supabase.from("custom_categories").select("*").eq("user_id", userId).eq("page_type", "prompt").order("position", { ascending: false });
        if (newCData) currentCategories = newCData as Category[];
      }
      setCategories(currentCategories);
    } else {
      alert("数据加载失败，请刷新重试。");
    }
  }, [userId]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() { await fetchData(controller.signal); }
    void load();
    return () => controller.abort();
  }, [fetchData]);

  // --- 分类操作 ---
  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    if (categories.find(c => c.name === newCatName.trim())) return alert("该分类已存在！");
    const newCat = { name: newCatName.trim(), page_type: 'prompt', user_id: userId, position: new Date().getTime() };
    const { data, error } = await supabase.from("custom_categories").insert(newCat).select().single();
    if (error) return alert("添加分类失败，请重试。");
    if (data) {
      setCategories(prev => [data, ...prev]);
      setActiveCategory(data.name);
      setIsCatModalOpen(false);
      setNewCatName("");
    }
  }

  async function handleDeleteCategory(id: string, name: string) {
    if (!confirm(`确定删除分类 "${name}" 吗？这不会删除提示词本身。`)) return;
    if (!await saved(supabase.from("custom_categories").delete().eq("user_id", userId).eq("id", id).select("id").single())) return;
    setCategories(prev => prev.filter(c => c.id !== id));
    if (activeCategory === name) setActiveCategory("全部");
  }

  // --- 提示词操作 ---
  function openAddModal() {
    setEditingId(null);
    setFormData({ title: "", content: "", category: activeCategory === "全部" ? "通用" : activeCategory });
    setIsModalOpen(true);
  }

  function openEditModal(prompt: PromptItem) {
    setEditingId(prompt.id);
    setFormData({ title: prompt.title, content: prompt.content, category: prompt.category });
    setIsModalOpen(true);
  }

  async function handleSavePrompt() {
    if (!formData.title.trim() || !formData.content.trim()) return alert("标题和内容不能为空！");
    const now = new Date().toISOString();
    const finalCategory = formData.category.trim() || "通用";

    if (editingId) {
      if (!await saved(supabase.from("prompts").update({ title: formData.title, content: formData.content, category: finalCategory, updated_at: now }).eq("user_id", userId).eq("id", editingId).select("id").single())) return;
    } else {
      if (!await saved(supabase.from("prompts").insert({ title: formData.title, content: formData.content, category: finalCategory, user_id: userId, created_at: now, updated_at: now, position: new Date().getTime() }))) return;
    }

    if (!categories.find(c => c.name === finalCategory)) {
      if ((await supabase.from("custom_categories").insert({ name: finalCategory, page_type: 'prompt', user_id: userId, position: new Date().getTime() })).error) alert("内容已保存，但分类同步失败。");
    }

    setIsModalOpen(false);
    fetchData();
  }

  async function handleDeletePrompt(id: string) {
    if (!confirm("确定要删除这个提示词吗？")) return;
    if (!await saved(supabase.from("prompts").delete().eq("user_id", userId).eq("id", id).select("id").single())) return;
    setPrompts(prev => prev.filter(p => p.id !== id));
  }

  async function handleCopy(id: string, content: string) {
    try { await navigator.clipboard.writeText(content); setCopiedId(id); setTimeout(() => setCopiedId(null), 2000); } catch (err) { alert("复制失败"); }
  }

  // 当前分类下的数据，也是拖拽的数据源
  const filteredPrompts = prompts
    .filter(p => {
      const matchCategory = activeCategory === "全部" || p.category === activeCategory;
      const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    }).sort((a, b) => b.position - a.position);

  // --- 🌟 双重拖拽逻辑 ---
  const onDragEnd = async (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;

    // 1. 拖拽分类
    if (type === "CATEGORY") {
      if (source.index === destination.index) return;
      const newCats = Array.from(categories);
      const [moved] = newCats.splice(source.index, 1);
      newCats.splice(destination.index, 0, moved);

      let newPos = moved.position;
      if (newCats.length === 1) newPos = new Date().getTime();
      else if (destination.index === 0) newPos = newCats[1].position + 1000;
      else if (destination.index === newCats.length - 1) newPos = newCats[newCats.length - 2].position - 1000;
      else newPos = (newCats[destination.index - 1].position + newCats[destination.index + 1].position) / 2;

      setCategories(newCats.map(c => c.id === moved.id ? { ...c, position: newPos } : c));
      await saved(supabase.from("custom_categories").update({ position: newPos }).eq("user_id", userId).eq("id", moved.id).select("id").single(), () => setCategories(categories));
      return;
    }

    // 2. 拖拽提示词卡片 (ITEM)
    if (type === "ITEM") {
      // 魔法：拖拽到某个分类上（归类）
      if (destination.droppableId.startsWith("moveTo_")) {
        const targetCategory = destination.droppableId.replace("moveTo_", "");
        const draggedItem = filteredPrompts[source.index];

        if (draggedItem.category === targetCategory) return;

        // 更新状态并持久化
        setPrompts(prev => prev.map(p => p.id === draggedItem.id ? { ...p, category: targetCategory } : p));
        await saved(supabase.from("prompts").update({ category: targetCategory }).eq("user_id", userId).eq("id", draggedItem.id).select("id").single(), () => setPrompts(prompts));
        return;
      }

      // 正常的同列表重排
      if (source.index === destination.index) return;
      const newFiltered = Array.from(filteredPrompts);
      const [moved] = newFiltered.splice(source.index, 1);
      newFiltered.splice(destination.index, 0, moved);

      let newPos = moved.position;
      if (newFiltered.length === 1) newPos = new Date().getTime();
      else if (destination.index === 0) newPos = newFiltered[1].position + 1000;
      else if (destination.index === newFiltered.length - 1) newPos = newFiltered[newFiltered.length - 2].position - 1000;
      else newPos = (newFiltered[destination.index - 1].position + newFiltered[destination.index + 1].position) / 2;

      setPrompts(prev => prev.map(p => p.id === moved.id ? { ...p, position: newPos } : p));
      await saved(supabase.from("prompts").update({ position: newPos }).eq("user_id", userId).eq("id", moved.id).select("id").single(), () => setPrompts(prompts));
    }
  };


  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar />
      <main className="custom-scrollbar relative flex-1 h-full overflow-y-auto p-4 md:p-8">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">

          <header className="surface-card flex flex-col gap-4 rounded-[2rem] p-6 md:flex-row md:items-center md:justify-between">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">✨ 提示词库</h1>
            <div className="flex items-center gap-3">
              <div className="relative">
                <input type="text" placeholder="搜索提示词..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-[200px] md:w-[260px] bg-slate-50 border border-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue-300 transition-all text-slate-700" />
                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              <div className="hidden items-center rounded-full bg-[rgba(255,255,255,0.7)] p-1 ring-1 ring-[rgba(148,163,184,0.14)] md:flex">
                <button onClick={() => setViewMode("card")} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === "card" ? "bg-white shadow-sm font-bold text-slate-800" : "text-slate-500 hover:text-slate-700"}`}>卡片</button>
                <button onClick={() => setViewMode("list")} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === "list" ? "bg-white shadow-sm font-bold text-slate-800" : "text-slate-500 hover:text-slate-700"}`}>列表</button>
              </div>
              <button onClick={openAddModal} className="bg-black hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md">+ 新建</button>
            </div>
          </header>

            <DragDropContext onDragEnd={onDragEnd}>
              <div className="custom-scrollbar surface-card flex items-center gap-2 overflow-x-auto rounded-[1.75rem] px-4 py-4">
                <button onClick={() => setActiveCategory("全部")} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all flex-shrink-0 ${activeCategory === "全部" ? "bg-blue-500 text-white shadow-sm" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"}`}>
                  全部
                </button>

                <Droppable droppableId="categories-list-prompt" direction="horizontal" type="CATEGORY">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="flex gap-2 items-center">
                      {categories.map((cat, index) => (
                        <Draggable key={cat.id} draggableId={cat.id} index={index}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>

                              {/* 🌟 核心修改：包裹提示词的分类按钮 */}
                              <Droppable droppableId={`moveTo_${cat.name}`} type="ITEM">
                                {(dropProvided, dropSnapshot) => (
                                  <div
                                    ref={dropProvided.innerRef}
                                    {...dropProvided.droppableProps}
                                    className={`group relative px-4 py-1.5 rounded-full text-sm font-medium flex items-center gap-1 transition-all flex-shrink-0 cursor-grab active:cursor-grabbing
                                      ${snapshot.isDragging ? "shadow-lg scale-105 z-50 bg-blue-50 border-blue-200" : ""}
                                      ${dropSnapshot.isDraggingOver ? "bg-green-500 text-white ring-4 ring-green-200 scale-110 z-50 shadow-xl" : activeCategory === cat.name ? "bg-blue-500 text-white shadow-sm" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"}
                                    `}
                                    onClick={() => setActiveCategory(cat.name)}
                                  >
                                    <span>{cat.name}</span>
                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id, cat.name); }} className={`ml-1 -mr-1.5 w-4 h-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${activeCategory === cat.name || dropSnapshot.isDraggingOver ? "hover:bg-white/20 text-white/70 hover:text-white" : "hover:bg-red-100 text-slate-300 hover:text-red-500"}`} title="删除分类">
                                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>

                                    {/* 隐藏的占位符 */}
                                    <div style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
                                      {dropProvided.placeholder}
                                    </div>
                                  </div>
                                )}
                              </Droppable>

                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>

                <button onClick={() => setIsCatModalOpen(true)} className="px-3 py-1.5 rounded-full text-sm text-slate-400 border border-dashed border-slate-300 hover:text-slate-600 hover:border-slate-400 flex-shrink-0 transition-colors">
                  + 新分类
                </button>
              </div>

              <Droppable droppableId="prompts-grid" direction={viewMode === "card" ? "horizontal" : "vertical"} type="ITEM">
                {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className={`min-h-[200px] pb-10 ${viewMode === "card" ? "flex flex-wrap gap-6" : "flex flex-col gap-3"}`}>
                    {filteredPrompts.length === 0 ? (
                      <div className="w-full py-16 flex flex-col items-center justify-center text-slate-400 gap-3 border-2 border-dashed border-slate-200 rounded-3xl">
                        <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        <p>该分类下暂无提示词</p>
                      </div>
                    ) : (
                      filteredPrompts.map((prompt, index) => (
                        <Draggable key={prompt.id} draggableId={prompt.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef} {...provided.draggableProps}
                              className={`group flex border transition-all duration-200 ${viewMode === "card" ? "surface-card h-[340px] w-full flex-col rounded-[2rem] p-6 md:w-[calc(50%_-_12px)] lg:w-[calc(33.333%_-_16px)]" : "surface-card w-full flex-row items-center justify-between rounded-[1.6rem] p-4 px-5"} ${snapshot.isDragging ? "scale-105 border-blue-400 shadow-2xl z-50" : "border-white/50 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_rgba(148,163,184,0.16)]"}`}
                            >
                              {viewMode === "card" ? (
                                <>
                                  <div className="flex justify-between items-start mb-3">
                                    <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded-md">{prompt.category}</span>
                                    <div className="flex items-center gap-1">
                                      <div {...provided.dragHandleProps} className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-slate-500 hover:bg-slate-50 cursor-grab active:cursor-grabbing rounded-lg transition-colors"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" /></svg></div>
                                      <button onClick={() => openEditModal(prompt)} className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                                      <button onClick={() => handleDeletePrompt(prompt.id)} className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                    </div>
                                  </div>
                                  <h3 className="font-bold text-lg text-slate-800 mb-2 line-clamp-1" title={prompt.title}>{prompt.title}</h3>
                                  <div className="custom-scrollbar surface-card-muted mb-4 flex-1 cursor-text overflow-y-auto rounded-[1.4rem] border border-transparent p-4 transition-colors hover:border-blue-100" onDoubleClick={() => openEditModal(prompt)}>
                                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{prompt.content}</p>
                                  </div>
                                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                                    <span className="text-[10px] text-slate-400 font-medium">更新于 {format(parseISO(prompt.updated_at), "yyyy-MM-dd")}</span>
                                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${copiedId === prompt.id ? "bg-green-100 text-green-600" : "bg-black text-white hover:bg-slate-800"}`}>{copiedId === prompt.id ? "已复制" : "复制"}</button>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="flex items-center gap-4 flex-1 min-w-0">
                                    <div {...provided.dragHandleProps} className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg></div>
                                    <span className="text-xs font-bold text-blue-500 bg-blue-50 px-2.5 py-1 rounded-md whitespace-nowrap">{prompt.category}</span>
                                    <h3 className="font-bold text-slate-800 truncate cursor-pointer hover:text-blue-500 transition-colors flex-1" onClick={() => openEditModal(prompt)}>{prompt.title}</h3>
                                  </div>
                                  <div className="flex items-center gap-3 ml-4 flex-shrink-0">
                                    <span className="text-xs text-slate-400 font-medium hidden lg:block mr-2">更新于 {format(parseISO(prompt.updated_at), "yyyy-MM-dd")}</span>
                                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${copiedId === prompt.id ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{copiedId === prompt.id ? "已复制" : "复制内容"}</button>
                                    <button onClick={() => handleDeletePrompt(prompt.id)} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>

        </div>

        {/* 提示词编辑弹窗 */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_80px_rgba(15,23,42,0.2)] animate-in fade-in zoom-in duration-200">
              <div className="flex items-center justify-between border-b border-slate-100 bg-[rgba(248,250,252,0.75)] p-6">
                <h3 className="text-xl font-bold text-slate-800">{editingId ? "编辑提示词" : "新建提示词"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-400 transition-colors">✕</button>
              </div>
              <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">标题</label>
                  <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">分类</label>
                  <input list="prompt-cat-list" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                  <datalist id="prompt-cat-list">{categories.map(c => <option key={c.id} value={c.name} />)}</datalist>
                </div>
                <div className="flex flex-col flex-1 min-h-[200px]">
                  <label className="block text-sm font-bold text-slate-700 mb-2">提示词内容</label>
                  <textarea className="w-full flex-1 min-h-[200px] bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800 resize-none custom-scrollbar" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})}></textarea>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 bg-[rgba(248,250,252,0.75)] p-6">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-200 transition-colors">取消</button>
                <button onClick={handleSavePrompt} className="bg-black hover:bg-slate-800 text-white px-8 py-2.5 rounded-xl font-bold transition-all shadow-md">保存</button>
              </div>
            </div>
          </div>
        )}

        {/* 新建分类弹窗 */}
        {isCatModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
            <div className="flex w-full max-w-sm flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.2)] animate-in fade-in zoom-in duration-200">
              <h3 className="text-xl font-bold text-slate-800">新建独立分类</h3>
              <div>
                <input autoFocus className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400" placeholder="例如：工作、写作..." value={newCatName} onChange={e => setNewCatName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddCategory()} />
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setIsCatModalOpen(false)} className="px-5 py-2.5 rounded-xl text-slate-600 font-medium bg-slate-100 hover:bg-slate-200">取消</button>
                <button onClick={handleAddCategory} className="bg-black text-white px-8 py-2.5 rounded-xl font-bold hover:bg-slate-800">创建</button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
