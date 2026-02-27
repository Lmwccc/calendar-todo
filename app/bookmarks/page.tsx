"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Sidebar from "@/components/Sidebar";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

type Bookmark = {
  id: string;
  user_id: string;
  title: string;
  url: string;
  category: string;
  position: number;
};

export default function BookmarksPage() {
  const [session, setSession] = useState<any>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isBrowserReady, setIsBrowserReady] = useState(false);
  
  const [activeCategory, setActiveCategory] = useState("全部");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: "", url: "", category: "" });

  useEffect(() => setIsBrowserReady(true), []);

  // --- 新增核心：捕捉小书签传过来的 URL 参数 ---
  useEffect(() => {
    if (!isBrowserReady) return; // 确保在浏览器环境下运行

    // 解析当前网址的参数
    const params = new URLSearchParams(window.location.search);
    const addTitle = params.get("addTitle");
    const addUrl = params.get("addUrl");

    // 如果发现是从小书签跳过来的
    if (addTitle || addUrl) {
      // 1. 自动填好表单数据，分类默认设为 "待整理" 方便后续归类
      setFormData({
        title: addTitle || "",
        url: addUrl || "",
        category: "待整理" 
      });
      setEditingId(null);
      
      // 2. 自动打开弹窗
      setIsModalOpen(true);

      // 3. 擦除网址栏的参数，变成干净的 /bookmarks
      // 这样刷新页面就不会再触发弹窗了
      window.history.replaceState(null, "", "/bookmarks");
    }
  }, [isBrowserReady]);
  // ------------------------------------------------

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user?.id) fetchBookmarks();
  }, [session?.user?.id]);

  async function fetchBookmarks() {
    const { data, error } = await supabase.from("bookmarks").select("*").order("position", { ascending: false });
    if (!error && data) setBookmarks(data as Bookmark[]);
  }

  function openAddModal() {
    setEditingId(null);
    setFormData({ title: "", url: "", category: activeCategory === "全部" ? "账号组1" : activeCategory });
    setIsModalOpen(true);
  }

  function openEditModal(bookmark: Bookmark) {
    setEditingId(bookmark.id);
    setFormData({ title: bookmark.title, url: bookmark.url, category: bookmark.category });
    setIsModalOpen(true);
  }

  async function handleSave() {
    if (!formData.title.trim() || !formData.url.trim()) return alert("标题和网址不能为空！");
    let url = formData.url.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;
    
    const finalCategory = formData.category.trim() || "默认";
    
    if (editingId) {
      await supabase.from("bookmarks").update({ title: formData.title, url, category: finalCategory }).eq("id", editingId);
    } else {
      await supabase.from("bookmarks").insert({ 
        title: formData.title, url, category: finalCategory, user_id: session.user.id, position: new Date().getTime() 
      });
    }
    setIsModalOpen(false);
    fetchBookmarks();
  }

  async function handleDelete(id: string) {
    if (!confirm("确定删除该书签？")) return;
    await supabase.from("bookmarks").delete().eq("id", id);
    setBookmarks(prev => prev.filter(b => b.id !== id));
  }

  async function handleCopy(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) { alert("复制失败"); }
  }

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    
    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    if (sourceIndex === destIndex) return;

    const newFiltered = Array.from(filteredBookmarks);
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

    setBookmarks(prev => prev.map(p => p.id === movedItem.id ? { ...p, position: newPosition } : p));
    
    supabase.from("bookmarks").update({ position: newPosition }).eq("id", movedItem.id).then(({ error }) => {
      if (error) console.error("排序保存失败", error);
    });
  };

  const categories = ["全部", ...Array.from(new Set(bookmarks.map(b => b.category)))];
  const filteredBookmarks = bookmarks.filter(b => activeCategory === "全部" || b.category === activeCategory).sort((a, b) => b.position - a.position);

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-[#EAF1FB]"><p className="text-slate-500">请先在主页登录...</p></div>;

  return (
    <div className="flex h-screen bg-[#EAF1FB] overflow-hidden">
      <Sidebar />
      <main className="flex-1 h-full overflow-y-auto p-4 md:p-8 custom-scrollbar relative">
        <div className="max-w-[1200px] mx-auto w-full flex flex-col gap-6">
          <header className="bg-white rounded-3xl shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">🔗 账号书签夹</h1>
            <button onClick={openAddModal} className="bg-black text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-slate-800 transition-colors">+ 添加书签</button>
          </header>

          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${activeCategory === cat ? "bg-blue-500 text-white shadow-sm shadow-blue-200" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"}`}>
                {cat}
              </button>
            ))}
          </div>

          {isBrowserReady && (
            <DragDropContext onDragEnd={onDragEnd}>
               <Droppable droppableId="bookmarks-grid" direction="horizontal">
                 {(provided) => (
                    <div {...provided.droppableProps} ref={provided.innerRef} className="flex flex-wrap gap-6 pb-10">
                      {filteredBookmarks.length === 0 ? (
                        <div className="w-full py-10 text-center text-slate-400">还没有任何书签哦</div>
                      ) : (
                        filteredBookmarks.map((bookmark, index) => (
                          <Draggable key={bookmark.id} draggableId={bookmark.id} index={index}>
                            {(provided, snapshot) => (
                              <div 
                                ref={provided.innerRef} 
                                {...provided.draggableProps} 
                                className={`w-full md:w-[calc(50%_-_12px)] lg:w-[calc(33.333%_-_16px)] bg-white rounded-2xl p-5 border flex flex-col justify-between h-[150px] group transition-all duration-200 ${snapshot.isDragging ? "border-blue-400 shadow-2xl z-50" : "border-slate-50 shadow-sm hover:shadow-md"}`}
                              >
                                <div className="flex justify-between items-start">
                                  <div className="flex flex-col min-w-0 pr-2">
                                    <div className="flex items-center gap-2 mb-1.5">
                                      <div {...provided.dragHandleProps} className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" /></svg>
                                      </div>
                                      <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded w-max">{bookmark.category}</span>
                                    </div>
                                    <h3 className="font-bold text-slate-800 truncate text-lg cursor-pointer hover:text-blue-500 transition-colors" onClick={() => openEditModal(bookmark)} title={bookmark.title}>{bookmark.title}</h3>
                                    <p className="text-xs text-slate-400 truncate mt-1">{bookmark.url}</p>
                                  </div>
                                  <button onClick={() => handleDelete(bookmark.id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
                                </div>
                                
                                <div className="flex items-center gap-2 mt-4">
                                  <a href={bookmark.url} target="_blank" rel="noopener noreferrer" className="flex-1 text-center bg-black text-white py-2 rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors">跳转访问</a>
                                  <button onClick={() => handleCopy(bookmark.id, bookmark.url)} className={`flex-1 text-center py-2 rounded-xl text-sm font-bold transition-colors ${copiedId === bookmark.id ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                                    {copiedId === bookmark.id ? "已复制" : "复制链接"}
                                  </button>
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
          )}
        </div>

        {/* 弹窗 */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-[2rem] shadow-2xl p-6 flex flex-col gap-5 animate-in fade-in zoom-in duration-200">
              <h3 className="text-xl font-bold text-slate-800">{editingId ? "编辑书签" : "添加新书签"}</h3>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">标签页名称</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all" placeholder="如：谷歌账号A - Gmail" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">网址 URL</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all" placeholder="https://..." value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">账号/环境分类</label>
                <input className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-400 focus:bg-white transition-all" placeholder="如：账号A" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
              </div>
              <div className="flex justify-end gap-3 mt-2">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 rounded-xl text-slate-600 font-medium bg-slate-100 hover:bg-slate-200 transition-colors">取消</button>
                <button onClick={handleSave} className="bg-black text-white px-8 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md">保存</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
