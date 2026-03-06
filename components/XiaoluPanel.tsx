"use client";

import { useEffect, useRef, type ChangeEvent, type FormEvent } from "react";

type ChatMessage = {
  id?: string;
  role: string;
  content: string;
};

type XiaoluPanelProps = {
  open: boolean;
  messages: ChatMessage[];
  input: string;
  isLoading?: boolean;
  errorMessage?: string;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

export default function XiaoluPanel({
  open,
  messages,
  input,
  isLoading,
  errorMessage,
  onInputChange,
  onSubmit,
  onClose,
}: XiaoluPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  return (
    <div
      className={`fixed left-20 md:left-28 bottom-24 z-40 w-[360px] max-w-[calc(100vw-96px)] transition-all duration-300 ${
        open
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <div className="rounded-3xl border border-slate-700 bg-[#1C1C22] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full overflow-hidden ring-2 ring-slate-500">
              <img src="/avatar.jpg" alt="小璐头像" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">小璐同学</p>
              <p className="text-xs text-slate-400">在线</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
          >
            关闭
          </button>
        </div>

        <div
          ref={scrollRef}
          className="max-h-[420px] min-h-[280px] overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar"
        >
          {errorMessage && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {errorMessage}
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={message.id ?? `msg-${index}`}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "bg-[#3B3C4F] text-white rounded-tr-sm"
                    : "bg-[#262730] text-slate-200 border border-white/10 rounded-tl-sm"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-[#262730] px-3 py-2 text-sm text-slate-300">
                小璐正在输入...
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="border-t border-white/10 p-3">
          <div className="relative">
            <input
              className="w-full rounded-2xl bg-[#262730] pl-4 pr-11 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-slate-500 placeholder-slate-500"
              value={input}
              onChange={onInputChange}
              placeholder="和小璐聊聊..."
            />
            <button
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
