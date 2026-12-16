"use client";

import Image from "next/image";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import XiaoluPanel from "@/components/XiaoluPanel";

type ChatMessage = {
  id?: string;
  role: string;
  content: string;
};

type XiaoluFloatProps = {
  messages: ChatMessage[];
  input: string;
  isLoading?: boolean;
  errorMessage?: string;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function XiaoluFloat({
  messages,
  input,
  isLoading,
  errorMessage,
  onInputChange,
  onSubmit,
}: XiaoluFloatProps) {
  const [open, setOpen] = useState(false);
  const [ripples, setRipples] = useState<number[]>([]);
  const [hint, setHint] = useState("");

  const unreadCount = useMemo(() => {
    if (open) return 0;
    return messages.filter((message) => message.role === "assistant").length;
  }, [messages, open]);

  const triggerRipple = () => {
    const id = Date.now();
    setRipples((prev) => [id, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item !== id));
    }, 1300);
  };

  const handleClick = () => {
    setOpen((prev) => !prev);
    triggerRipple();
  };

  const handleDoubleClick = () => {
    setHint("我在这里");
    triggerRipple();
    window.setTimeout(() => setHint(""), 1300);
  };

  return (
    <>
      <XiaoluPanel
        open={open}
        messages={messages}
        input={input}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onInputChange={onInputChange}
        onSubmit={onSubmit}
        onClose={() => setOpen(false)}
      />

      <div className="fixed bottom-6 left-3 z-50 md:left-5">
        {ripples.map((rippleId) => (
          <span key={rippleId} className="xiaolu-ripple absolute inset-0 rounded-full border border-sky-300/70" />
        ))}

        {hint && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl bg-slate-900 px-2 py-1 text-xs text-white shadow-lg">
            {hint}
          </div>
        )}

        <div className="xiaolu-bob relative h-[4.5rem] w-[4.5rem]">
          <button
            type="button"
            onClick={handleClick}
            onDoubleClick={handleDoubleClick}
            className="xiaolu-ball group relative h-full w-full rounded-full border border-white/60 shadow-[0_18px_38px_rgba(15,23,42,0.22)]"
            aria-label="切换小鹿聊天面板"
          >
            <Image width={96} height={96}
              src="/avatar.jpg"
              alt="小鹿悬浮助手"
              className="h-full w-full rounded-full object-cover"
            />
            <span className="xiaolu-glow pointer-events-none absolute inset-0 rounded-full" />
            <span className="pointer-events-none absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white shadow-lg shadow-rose-400/35">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
