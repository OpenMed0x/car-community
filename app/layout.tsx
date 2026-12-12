import type { Metadata } from 'next';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ToastHost from '@/components/ToastHost';

export const metadata: Metadata = {
  title: {
    default: '曲轴箱 · 全球跑车与古董车机械档案',
    template: '%s · 曲轴箱'
  },
  description:
    '全球跑车与古董车技术发烧友聚集地：技术档案、修复讨论、藏品研究，另有在售车型与认证二手车。',
  applicationName: '曲轴箱',
  authors: [{ name: 'CRANKCASE' }],
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: '曲轴箱 · CRANKCASE',
    title: '曲轴箱 · 全球跑车与古董车机械档案',
    description: '全球跑车与古董车技术社区：技术档案、藏品研究、超跑天梯与认证二手车。'
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
        <ToastHost />
      </body>
    </html>
  );
}
