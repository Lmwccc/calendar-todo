"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/Sidebar";
import { format, parseISO } from "date-fns";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

// --- 类型定义 ---
type PromptItem = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
  updated_at: string;
  position: number;
};

export default function PromptsPage() {
  const [session, setSession] = useState<any>(null);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [isBrowserReady, setIsBrowserReady] = useState(false); 
  
  // UI 状态
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // 新增：视图模式状态 (默认使用卡片视图)
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  
  // 弹窗表单状态
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: "", content: "", category: "" });

  useEffect(() => setIsBrowserReady(true), []);

  // 初始化与数据拉取
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user?.id) fetchPrompts();
  }, [session?.user?.id]);

  async function fetchPrompts() {
    const { data, error } = await supabase
      .from("prompts")
      .select("*")
      .order("position", { ascending: false }); 
    if (error) {
      console.error(error);
    } else {
      setPrompts(data as PromptItem[]);
    }
  }

  // --- CRUD 操作 ---
  function openAddModal() {
    setEditingId(null);
    const defaultCategory = activeCategory === "全部" ? "" : activeCategory;
    setFormData({ title: "", content: "", category: defaultCategory });
    setIsModalOpen(true);
  }

  function openEditModal(prompt: PromptItem) {
    setEditingId(prompt.id);
    setFormData({ title: prompt.title, content: prompt.content, category: prompt.category });
    setIsModalOpen(true);
  }

  async function handleSave() {
    if (!formData.title.trim() || !formData.content.trim()) return alert("标题和内容不能为空！");
    
    const now = new Date().toISOString();
    const finalCategory = formData.category.trim() || "通用";
    
    if (editingId) {
      const { error } = await supabase
        .from("prompts")
        .update({ title: formData.title, content: formData.content, category: finalCategory, updated_at: now })
        .eq("id", editingId);
      if (error) alert(error.message);
    } else {
      const { error } = await supabase
        .from("prompts")
        .insert({ 
          title: formData.title, 
          content: formData.content, 
          category: finalCategory, 
          user_id: session.user.id, 
          created_at: now, 
          updated_at: now,
          position: new Date().getTime() 
        });
      if (error) alert(error.message);
    }
    
    setIsModalOpen(false);
    fetchPrompts(); 
  }

  async function handleDelete(id: string) {
    if (!confirm("确定要删除这个提示词吗？")) return;
    const { error } = await supabase.from("prompts").delete().eq("id", id);
    if (!error) setPrompts(prev => prev.filter(p => p.id !== id));
  }

  async function handleCopy(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000); 
    } catch (err) {
      alert("复制失败，请手动复制");
    }
  }

  // --- 拖拽逻辑 ---
  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    if (sourceIndex === destIndex) return;

    const newFiltered = Array.from(filteredPrompts);
    const [movedItem] = newFiltered.splice(sourceIndex, 1);
    newFiltered.splice(destIndex, 0, movedItem);

    let newPosition = movedItem.position;
    
    if (newFiltered.length === 1) {
      newPosition = new Date().getTime(); 
    } else if (destIndex === 0) {
      newPosition = newFiltered[1].position + 1000;
    } else if (destIndex === newFiltered.length - 1) {
      newPosition = newFiltered[newFiltered.length - 2].position - 1000;
    } else {
      const prevPos = newFiltered[destIndex - 1].position;
      const nextPos = newFiltered[destIndex + 1].position;
      newPosition = (prevPos + nextPos) / 2;
    }

    setPrompts(prev => prev.map(p => p.id === movedItem.id ? { ...p, position: newPosition } : p));

    supabase.from("prompts").update({ position: newPosition }).eq("id", movedItem.id).then(({ error }) => {
      if (error) console.error("排序保存失败", error);
    });
  };

  // --- 过滤与排序逻辑 ---
  const categories = ["全部", ...Array.from(new Set(prompts.map(p => p.category)))];
  
  const filteredPrompts = prompts
    .filter(p => {
      const matchCategory = activeCategory === "全部" || p.category === activeCategory;
      const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    })
    .sort((a, b) => b.position - a.position);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-[#EAF1FB]"><p className="text-slate-500">请先在主看板页面登录...</p></div>;

  return (
    <div className="flex h-screen bg-[#EAF1FB] overflow-hidden">
      <Sidebar />

      <main className="flex-1 h-full overflow-y-auto p-4 md:p-8 custom-scrollbar relative">
        <div className="max-w-[1200px] mx-auto w-full flex flex-col gap-6">
          
          <header className="bg-white rounded-3xl shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              ✨ 提示词库
            </h1>
            <div className="flex items-center gap-3">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="搜索提示词..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-[200px] md:w-[260px] bg-slate-50 border border-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none focus:border-blue-300 transition-all text-slate-700"
                />
                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              
              {/* 视图切换器 */}
              <div className="hidden md:flex bg-slate-100 p-1 rounded-xl items-center">
                <button 
                  onClick={() => setViewMode("card")} 
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === "card" ? "bg-white shadow-sm font-bold text-slate-800" : "text-slate-500 hover:text-slate-700"}`}
                >
                  卡片
                </button>
                <button 
                  onClick={() => setViewMode("list")} 
                  className={`px-3 py-1.5 rounded-lg text-sm transition-all ${viewMode === "list" ? "bg-white shadow-sm font-bold text-slate-800" : "text-slate-500 hover:text-slate-700"}`}
                >
                  列表
                </button>
              </div>

              <button onClick={openAddModal} className="bg-black hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md">
                + 新建
              </button>
            </div>
          </header>

          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button 
                key={cat} 
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${activeCategory === cat ? "bg-blue-500 text-white shadow-sm shadow-blue-200" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"}`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isBrowserReady && (
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId="prompts-grid" direction={viewMode === "card" ? "horizontal" : "vertical"}>
                {(provided) => (
                  <div 
                    {...provided.droppableProps} 
                    ref={provided.innerRef}
                    className={`flex flex-wrap pb-10 ${viewMode === "card" ? "gap-6" : "gap-3 flex-col"}`}
                  >
                    {filteredPrompts.length === 0 ? (
                      <div className="w-full py-10 text-center text-slate-400">没有找到匹配的提示词</div>
                    ) : (
                      filteredPrompts.map((prompt, index) => (
                        <Draggable key={prompt.id} draggableId={prompt.id} index={index}>
                          {(provided, snapshot) => (
                            <div 
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`bg-white rounded-3xl border transition-shadow transition-colors duration-200 group flex ${
                                viewMode === "card" 
                                  ? "w-full md:w-[calc(50%_-_12px)] lg:w-[calc(33.333%_-_16px)] h-[340px] flex-col p-6" 
                                  : "w-full h-auto flex-row items-center justify-between p-4 px-5"
                              } ${
                                snapshot.isDragging ? "border-blue-400 shadow-2xl z-50" : "border-slate-50 shadow-sm hover:shadow-md"
                              }`}
                            >
                              {viewMode === "card" ? (
                                /* --- 卡片视图 UI --- */
                                <>
                                  <div className="flex justify-between items-start mb-3">
                                    <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded-md">{prompt.category}</span>
                                    <div className="flex items-center gap-1">
                                      <div {...provided.dragHandleProps} className="w-7 h-7 flex items-center justify-center text-slate-300 hover:text-slate-500 hover:bg-slate-50 cursor-grab active:cursor-grabbing rounded-lg transition-colors" title="按住拖拽排序">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" /></svg>
                                      </div>
                                      <button onClick={() => openEditModal(prompt)} className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="编辑">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                      </button>
                                      <button onClick={() => handleDelete(prompt.id)} className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" title="删除">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  <h3 className="font-bold text-lg text-slate-800 mb-2 line-clamp-1" title={prompt.title}>{prompt.title}</h3>
                                  <div className="flex-1 bg-slate-50/80 hover:bg-slate-50 rounded-xl p-3 mb-4 overflow-y-auto custom-scrollbar border border-transparent hover:border-blue-100 transition-colors cursor-text" onDoubleClick={() => openEditModal(prompt)} title="向下滚动阅读，双击可直接编辑">
                                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{prompt.content}</p>
                                  </div>
                                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                                    <span className="text-[10px] text-slate-400 font-medium">更新于 {format(parseISO(prompt.updated_at), "yyyy-MM-dd HH:mm")}</span>
                                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${copiedId === prompt.id ? "bg-green-100 text-green-600" : "bg-black text-white hover:bg-slate-800"}`}>
                                      {copiedId === prompt.id ? (
                                        <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>已复制</>
                                      ) : (
                                        <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>复制</>
                                      )}
                                    </button>
                                  </div>
                                </>
                              ) : (
                                /* --- 列表视图 UI --- */
                                <>
                                  <div className="flex items-center gap-4 flex-1 min-w-0">
                                    <div {...provided.dragHandleProps} className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing" title="按住拖拽排序">
                                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg>
                                    </div>
                                    <span className="text-xs font-bold text-blue-500 bg-blue-50 px-2.5 py-1 rounded-md whitespace-nowrap">{prompt.category}</span>
                                    <h3 className="font-bold text-slate-800 truncate cursor-pointer hover:text-blue-500 transition-colors flex-1" onClick={() => openEditModal(prompt)} title="点击编辑">{prompt.title}</h3>
                                  </div>
                                  <div className="flex items-center gap-3 ml-4 flex-shrink-0">
                                    <span className="text-xs text-slate-400 font-medium hidden lg:block mr-2">更新于 {format(parseISO(prompt.updated_at), "yyyy-MM-dd")}</span>
                                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${copiedId === prompt.id ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                                      {copiedId === prompt.id ? "已复制" : "复制内容"}
                                    </button>
                                    <button onClick={() => handleDelete(prompt.id)} className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" title="删除">
                                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                    </button>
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
          )}
        </div>

        {/* 弹窗 (Modal) */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xl font-bold text-slate-800">{editingId ? "编辑提示词" : "新建提示词"}</h3>
                <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-400 transition-colors">✕</button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto space-y-5 custom-scrollbar">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">标题</label>
                  <input type="text" placeholder="例如：AI 论文润色助手" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">分类</label>
                  <input 
                    type="text" 
                    placeholder="输入新分类，或从下拉列表选择" 
                    list="category-list" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800" 
                    value={formData.category} 
                    onChange={e => setFormData({...formData, category: e.target.value})} 
                  />
                  <datalist id="category-list">
                    {categories.filter(c => c !== "全部").map(cat => (
                      <option key={cat} value={cat} />
                    ))}
                    {!categories.includes("通用") && <option value="通用" />}
                  </datalist>
                </div>
                <div className="flex flex-col flex-1 min-h-[200px]">
                  <label className="block text-sm font-bold text-slate-700 mb-2">提示词内容</label>
                  <textarea placeholder="在这里输入你的提示词模板..." className="w-full flex-1 min-h-[200px] bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all text-slate-800 resize-none custom-scrollbar" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})}></textarea>
                </div>
              </div>
              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl font-medium text-slate-600 hover:bg-slate-200 transition-colors">取消</button>
                <button onClick={handleSave} className="bg-black hover:bg-slate-800 text-white px-8 py-2.5 rounded-xl font-bold transition-all shadow-md">保存</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
