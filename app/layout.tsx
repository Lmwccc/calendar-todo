import "./globals.css";
import type { Metadata } from "next";
import { Calistoga, JetBrains_Mono, Noto_Sans_SC } from "next/font/google";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const calistoga = Calistoga({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

const notoSansSc = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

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
      <body
        className={`${calistoga.variable} ${notoSansSc.variable} ${jetbrainsMono.variable} font-body`}
      >
        {children}
      </body>
    </html>
  );
}
