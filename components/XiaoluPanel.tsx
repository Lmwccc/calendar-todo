"use client";

import Image from "next/image";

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
      className={`fixed bottom-24 left-4 z-40 w-[360px] max-w-[calc(100vw-32px)] transition-all duration-300 md:left-32 md:max-w-[calc(100vw-176px)] ${
        open
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <div className="overflow-hidden rounded-[2rem] border border-slate-800/70 bg-[#16171d]/95 shadow-[0_28px_70px_rgba(15,23,42,0.4)] backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-full ring-2 ring-white/20">
              <Image width={96} height={96} src="/avatar.jpg" alt="小鹿头像" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">小鹿同学</p>
              <p className="text-xs text-slate-400">在线陪伴</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
          >
            关闭
          </button>
        </div>

        <div
          ref={scrollRef}
          className="custom-scrollbar max-h-[420px] min-h-[280px] overflow-y-auto px-4 py-3 space-y-3"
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
                className={`max-w-[85%] rounded-2xl px-3 py-2.5 text-sm leading-relaxed ${
                  message.role === "user"
                    ? "rounded-tr-sm bg-[#3559d8] text-white"
                    : "rounded-tl-sm border border-white/10 bg-[#23252e] text-slate-200"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-[#23252e] px-3 py-2 text-sm text-slate-300">
                小鹿正在输入...
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="border-t border-white/10 p-3">
          <div className="relative">
            <input
              className="w-full rounded-2xl border border-white/8 bg-[#23252e] py-3 pl-4 pr-11 text-sm text-white outline-none focus:border-sky-400/45 focus:ring-2 focus:ring-sky-400/20 placeholder-slate-500"
              value={input}
              onChange={onInputChange}
              placeholder="和小鹿聊聊今天的安排..."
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
