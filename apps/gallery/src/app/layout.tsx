import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "光落下的地方｜照片档案",
  description: "以时间与 Tag 重新组合的个人照片档案。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
