"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const pathname = usePathname();

  // 定义导航菜单
  const navItems = [
    {
      name: "主看板 (Dashboard)",
      path: "/",
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      name: "提示词库 (Prompts)",
      path: "/prompts",
      icon: (
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
  ];

  return (
    <aside className="w-[80px] bg-white border-r border-slate-100 flex flex-col items-center py-8 gap-6 shadow-sm z-50 flex-shrink-0 h-full">
      {/* 顶部 Logo / 头像占位 */}
      <div className="w-10 h-10 bg-blue-500 rounded-2xl flex items-center justify-center text-white font-bold shadow-md shadow-blue-200 mb-4 cursor-default">
        文
      </div>

      {/* 导航菜单区 */}
      <nav className="flex flex-col gap-4 flex-1 w-full items-center">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link key={item.path} href={item.path} className="group relative">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  isActive
                    ? "bg-blue-500 text-white shadow-md shadow-blue-200 scale-105"
                    : "text-slate-400 hover:bg-blue-50 hover:text-blue-500"
                }`}
              >
                {item.icon}
              </div>
              
              {/* 悬浮提示框 (Tooltip) */}
              <div className="absolute left-[60px] top-1/2 -translate-y-1/2 bg-slate-800 text-white text-xs font-medium px-3 py-2 rounded-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 whitespace-nowrap z-50 translate-x-2 group-hover:translate-x-0 shadow-xl">
                {item.name}
              </div>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
