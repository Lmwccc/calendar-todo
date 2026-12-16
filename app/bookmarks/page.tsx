"use client";

import AuthGate from "@/components/AuthGate";
import type { Session } from "@supabase/supabase-js";
import { saved } from "@/lib/mutations";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/Sidebar";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

type Bookmark = { id: string; user_id: string; title: string; url: string; category: string; position: number; visit_count?: number | null; };
type Category = { id: string; user_id: string; page_type: string; name: string; position: number; };

export default function BookmarksPage() {
  return <AuthGate>{session => <Workspace key={session.user.id} session={session} />}</AuthGate>;
}

function Workspace({ session }: { session: Session }) {
  const userId = session.user.id;
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [activeCategory, setActiveCategory] = useState("全部");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [incoming] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const title = params.get("addTitle") || "";
    const url = params.get("addUrl") || "";
    return title || url ? { title, url, category: "待整理" } : null;
  });
  const [isModalOpen, setIsModalOpen] = useState(Boolean(incoming));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(incoming ?? { title: "", url: "", category: "" });

  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");


  useEffect(() => {
    if (incoming) window.history.replaceState(window.history.state, "", "/bookmarks");
  }, [incoming]);

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    const { data: bData } = await supabase.from("bookmarks").select("*").eq("user_id", userId).order("position", { ascending: false });
    const { data: cData } = await supabase.from("custom_categories").select("*").eq("user_id", userId).eq("page_type", "bookmark").order("position", { ascending: false });
    
    if (signal?.aborted) return;
    if (bData && cData) {
      setBookmarks(bData as Bookmark[]);
      let currentCategories = cData as Category[];
      
      const existingNames = new Set(currentCategories.map(c => c.name));
      const toInsert = Array.from(new Set(bData.map(b => b.category)))
        .filter(name => name && !existingNames.has(name) && name !== "全部")
        .map(name => ({ name, page_type: 'bookmark', user_id: userId, position: new Date().getTime() }));

      if (toInsert.length > 0) {
        if (!await saved(supabase.from("custom_categories").insert(toInsert))) return;
        const { data: newCData } = await supabase.from("custom_categories").select("*").eq("user_id", userId).eq("page_type", "bookmark").order("position", { ascending: false });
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

  // --- 分类相关操作 ---
  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    if (categories.find(c => c.name === newCatName.trim())) return alert("该分类已存在！");
    const newCat = { name: newCatName.trim(), page_type: 'bookmark', user_id: userId, position: new Date().getTime() };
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
    if (!confirm(`确定删除分类 "${name}" 吗？这不会删除其中的书签。`)) return;
    if (!await saved(supabase.from("custom_categories").delete().eq("user_id", userId).eq("id", id).select("id").single())) return;
    setCategories(prev => prev.filter(c => c.id !== id));
    if (activeCategory === name) setActiveCategory("全部");
  }

  // --- 书签相关操作 ---
  function openAddModal() {
    setEditingId(null);
    setFormData({ title: "", url: "", category: activeCategory === "全部" ? "工具" : activeCategory });
    setIsModalOpen(true);
  }

  function openEditModal(bookmark: Bookmark) {
    setEditingId(bookmark.id);
    setFormData({ title: bookmark.title, url: bookmark.url, category: bookmark.category });
    setIsModalOpen(true);
  }

  async function handleSaveBookmark() {
    if (!formData.title.trim() || !formData.url.trim()) return alert("标题和网址不能为空！");
    let url = formData.url.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;
    const finalCategory = formData.category.trim() || "默认";
    
    if (editingId) {
      if (!await saved(supabase.from("bookmarks").update({ title: formData.title, url, category: finalCategory }).eq("user_id", userId).eq("id", editingId).select("id").single())) return;
    } else {
      if (!await saved(supabase.from("bookmarks").insert({ title: formData.title, url, category: finalCategory, user_id: userId, position: new Date().getTime(), visit_count: 0 }))) return;
    }
    
    if (!categories.find(c => c.name === finalCategory)) {
      if ((await supabase.from("custom_categories").insert({ name: finalCategory, page_type: 'bookmark', user_id: userId, position: new Date().getTime() })).error) alert("内容已保存，但分类同步失败。");
    }
    
    setIsModalOpen(false);
    fetchData();
  }

  async function handleDeleteBookmark(id: string) {
    if (!confirm("确定删除该书签？")) return;
    if (!await saved(supabase.from("bookmarks").delete().eq("user_id", userId).eq("id", id).select("id").single())) return;
    setBookmarks(prev => prev.filter(b => b.id !== id));
  }

  async function handleCopy(id: string, url: string) {
    try { await navigator.clipboard.writeText(url); setCopiedId(id); setTimeout(() => setCopiedId(null), 2000); } catch (err) { alert("复制失败"); }
  }

  async function handleVisitBookmark(bookmark: Bookmark) {
    window.open(bookmark.url, "_blank", "noopener,noreferrer");

    const nextVisitCount = (bookmark.visit_count ?? 0) + 1;
    setBookmarks(prev => prev.map(item => item.id === bookmark.id ? { ...item, visit_count: nextVisitCount } : item));

    const { error } = await supabase.from("bookmarks").update({ visit_count: nextVisitCount }).eq("user_id", userId).eq("id", bookmark.id).select("id").single();
    if (error) {
      alert("访问次数保存失败。");
      setBookmarks(prev => prev.map(item => item.id === bookmark.id ? { ...item, visit_count: bookmark.visit_count ?? 0 } : item));
    }
  }

  const filteredBookmarks = bookmarks
    .filter(b => activeCategory === "全部" || b.category === activeCategory)
    .sort((a, b) => {
      const visitDiff = (b.visit_count ?? 0) - (a.visit_count ?? 0);
      if (visitDiff !== 0) return visitDiff;
      return b.position - a.position;
    });

  // --- 🌟 双重拖拽排序核心逻辑 ---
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

    // 2. 拖拽书签 (包含归类和重排)
    if (type === "ITEM") {
      // 魔法：如果是拖拽到了某个分类标签上（归类）
      if (destination.droppableId.startsWith("moveTo_")) {
        const targetCategory = destination.droppableId.replace("moveTo_", "");
        const draggedItem = filteredBookmarks[source.index];

        // 如果拖到的还是原本的分类，无事发生
        if (draggedItem.category === targetCategory) return; 

        // 乐观更新：修改分类
        setBookmarks(prev => prev.map(p => p.id === draggedItem.id ? { ...p, category: targetCategory } : p));
        await saved(supabase.from("bookmarks").update({ category: targetCategory }).eq("user_id", userId).eq("id", draggedItem.id).select("id").single(), () => setBookmarks(bookmarks));
        return;
      }

      // 如果是正常的同列表内重排
      if (source.index === destination.index) return;
      const newFiltered = Array.from(filteredBookmarks);
      const [moved] = newFiltered.splice(source.index, 1);
      newFiltered.splice(destination.index, 0, moved);

      let newPos = moved.position;
      if (newFiltered.length === 1) newPos = new Date().getTime(); 
      else if (destination.index === 0) newPos = newFiltered[1].position + 1000;
      else if (destination.index === newFiltered.length - 1) newPos = newFiltered[newFiltered.length - 2].position - 1000;
      else newPos = (newFiltered[destination.index - 1].position + newFiltered[destination.index + 1].position) / 2;

      setBookmarks(prev => prev.map(p => p.id === moved.id ? { ...p, position: newPos } : p));
      await saved(supabase.from("bookmarks").update({ position: newPos }).eq("user_id", userId).eq("id", moved.id).select("id").single(), () => setBookmarks(bookmarks));
    }
  };


  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar />
      <main className="custom-scrollbar relative flex-1 h-full overflow-y-auto p-4 md:p-8">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
          <header className="surface-card flex flex-col gap-4 rounded-[2rem] p-6 md:flex-row md:items-center md:justify-between">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">🔗 账号书签夹</h1>
            <button onClick={openAddModal} className="bg-black text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-slate-800 transition-colors">+ 添加书签</button>
          </header>

            <DragDropContext onDragEnd={onDragEnd}>
              {/* 分类栏 */}
              <div className="custom-scrollbar surface-card flex items-center gap-2 overflow-x-auto rounded-[1.75rem] px-4 py-4">
                <button onClick={() => setActiveCategory("全部")} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all flex-shrink-0 ${activeCategory === "全部" ? "bg-blue-500 text-white shadow-sm" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"}`}>
                  全部
                </button>

                <Droppable droppableId="categories-list" direction="horizontal" type="CATEGORY">
                  {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="flex gap-2 items-center">
                      {categories.map((cat, index) => (
                        <Draggable key={cat.id} draggableId={cat.id} index={index}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                              
                              {/* 🌟 核心修改：将分类按钮包裹在 Droppable 内 */}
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
                                    
                                    {/* 隐藏的占位符，防止拖入时撑破分类按钮的样式 */}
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

              {/* 书签卡片网格 */}
              <Droppable droppableId="bookmarks-grid" direction="horizontal" type="ITEM">
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="flex min-h-[200px] flex-wrap gap-6 pb-10">
                    {filteredBookmarks.length === 0 ? (
                      <div className="w-full py-16 flex flex-col items-center justify-center text-slate-400 gap-3 border-2 border-dashed border-slate-200 rounded-3xl">
                        <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" /></svg>
                        <p>该分类下暂无书签</p>
                      </div>
                    ) : (
                      filteredBookmarks.map((bookmark, index) => (
                        <Draggable key={bookmark.id} draggableId={bookmark.id} index={index}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} className={`surface-card group flex h-[150px] w-full flex-col justify-between rounded-[1.8rem] border p-5 transition-all duration-200 md:w-[calc(50%_-_12px)] lg:w-[calc(33.333%_-_16px)] ${snapshot.isDragging ? "scale-105 border-blue-400 shadow-2xl z-50" : "border-white/50 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_rgba(148,163,184,0.16)]"}`}>
                              <div className="flex justify-between items-start">
                                <div className="flex flex-col min-w-0 pr-2">
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <div {...provided.dragHandleProps} className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" /></svg></div>
                                    <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded w-max">{bookmark.category}</span>
                                  </div>
                                  <h3 className="font-bold text-slate-800 truncate text-lg cursor-pointer hover:text-blue-500 transition-colors" onClick={() => openEditModal(bookmark)} title={bookmark.title}>{bookmark.title}</h3>
                                  <p className="text-xs text-slate-400 truncate mt-1">{bookmark.url}</p>
                                </div>
                                <div className="flex shrink-0 items-start gap-2">
                                  <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-100">{bookmark.visit_count ?? 0} 次访问</span>
                                  <button onClick={() => handleDeleteBookmark(bookmark.id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mt-4">
                                <button type="button" onClick={() => handleVisitBookmark(bookmark)} className="flex-1 text-center bg-black text-white py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors">跳转访问</button>
                                <button onClick={() => handleCopy(bookmark.id, bookmark.url)} className={`flex-1 text-center py-2 rounded-xl text-sm font-bold transition-colors ${copiedId === bookmark.id ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{copiedId === bookmark.id ? "已复制" : "复制链接"}</button>
                              </div>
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

        {/* 书签编辑弹窗 */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
            <div className="flex w-full max-w-md flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.2)] animate-in fade-in zoom-in duration-200">
              <h3 className="text-xl font-bold text-slate-800">{editingId ? "编辑书签" : "添加新书签"}</h3>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">标签页名称</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">网址</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400" value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">分类</label>
                <input list="cat-list" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                <datalist id="cat-list">{categories.map(c => <option key={c.id} value={c.name} />)}</datalist>
              </div>
              <div className="flex justify-end gap-3 mt-2">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-slate-600 font-medium bg-slate-100 hover:bg-slate-200 transition-colors">取消</button>
                <button onClick={handleSaveBookmark} className="bg-black text-white px-8 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md">保存</button>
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
                <input autoFocus className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400" placeholder="例如：设计资源、接口文档..." value={newCatName} onChange={e => setNewCatName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddCategory()} />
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
