import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '墨韵 MoYun - 小说人物情绪音乐生成器',
  description:
    '通过 AI 分析小说中人物的性格特质与情绪状态，生成与之契合的专属音乐。将文字中的情感转化为可聆听的旋律。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
