import "./globals.css";
import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Calendar Todo",
  description: "一个聚合日历、待办、日程和长期学习看板的个人工作台。",
  openGraph: {
    title: "Calendar Todo",
    description: "一个聚合日历、待办、日程和长期学习看板的个人工作台。",
    url: "/",
    siteName: "Calendar Todo",
    images: [
      {
        url: "https://bolt.new/static/og_default.png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Calendar Todo",
    description: "一个聚合日历、待办、日程和长期学习看板的个人工作台。",
    images: [
      {
        url: "https://bolt.new/static/og_default.png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="font-body">
        {children}
      </body>
    </html>
  );
}
