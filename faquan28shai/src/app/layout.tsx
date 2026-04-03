import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "发圈 28 晒",
  description: "按分类选择发圈场景，并进入后续模板编辑流程。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
