"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    path: "/",
    label: "主页",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        />
      </svg>
    ),
  },
  {
    path: "/weather",
    label: "天气",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17.5 19H8a5 5 0 111.2-9.85A7 7 0 0122 12a4 4 0 01-4.5 7z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 21l-1 1m5-1l-1 1m5-1l-1 1" />
      </svg>
    ),
  },
  {
    path: "/prompts",
    label: "提示词",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    path: "/bookmarks",
    label: "书签",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
        />
      </svg>
    ),
  },
  {
    path: "/size-advisor",
    label: "尺码顾问",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="surface-card sticky top-0 z-20 flex h-screen w-[88px] flex-col items-center justify-between overflow-hidden rounded-none border-y-0 border-l-0 px-3 py-6 md:w-[108px]">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-[1.75rem] bg-slate-900 text-lg font-bold text-white shadow-[0_18px_40px_rgba(15,23,42,0.22)]">
            记
          </div>
          <div className="text-center">
            <p className="font-display text-sm text-slate-900">Calendar</p>
            <p className="text-[11px] font-medium tracking-[0.22em] text-slate-400">TODO</p>
          </div>
        </div>

        <nav className="custom-scrollbar flex w-full flex-1 flex-col items-center gap-4 overflow-y-auto pr-1">
          {navItems.map((item) => {
            const isActive = item.path === "/" ? pathname === "/" : pathname.startsWith(item.path);
            return (
              <Link key={item.path} href={item.path} className="w-full">
                <div
                  className={`group flex w-full flex-col items-center gap-2 rounded-[1.6rem] px-2 py-3 text-xs font-medium transition-all duration-300 ${
                    isActive
                      ? "bg-slate-900 text-white shadow-[0_16px_30px_rgba(15,23,42,0.18)]"
                      : "text-slate-500 hover:bg-white/65 hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-[1.2rem] transition-all ${
                      isActive ? "bg-white/12" : "bg-slate-100/80 group-hover:bg-white"
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span className="hidden text-[11px] tracking-[0.08em] md:block">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-full border border-white/55 bg-white/70 px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-slate-400">
        FLOW
      </div>
    </aside>
  );
}
