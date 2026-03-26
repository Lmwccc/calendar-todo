import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "尺码推荐中心 | Calendar Todo",
  description: "上传参考尺码表与待选款尺码表，辅助完成尺码比对与推荐。",
};

export default function SizeAdvisorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
