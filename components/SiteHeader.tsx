'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFavorites } from '@/lib/stores';
import { toast } from '@/lib/toast';

const NAV = [
  { key: 'home', label: '首页', href: '/' },
  { key: 'cars', label: '车型库', href: '/cars' },
  { key: 'classic', label: '古董车', href: '/classic' },
  { key: 'supercar', label: '超跑', href: '/supercar' },
  { key: 'used', label: '二手车', href: '/used' },
  { key: 'community', label: '技术社区', href: '/community' },
  { key: 'news', label: '资讯', href: '/news' },
  { key: 'tools', label: '购车工具', href: '/tools' },
  { key: 'assistant', label: 'AI 助手', href: '/assistant' }
];

function activeKey(pathname: string): string {
  if (pathname === '/') return 'home';
  if (pathname.startsWith('/cars')) return 'cars';
  if (pathname.startsWith('/classic')) return 'classic';
  if (pathname.startsWith('/supercar')) return 'supercar';
  if (pathname.startsWith('/legends')) return pathname.includes('/super/') ? 'supercar' : 'classic';
  if (pathname.startsWith('/used')) return 'used';
  if (pathname.startsWith('/community') || pathname.startsWith('/research')) return 'community';
  if (pathname.startsWith('/news')) return 'news';
  if (pathname.startsWith('/tools')) return 'tools';
  if (pathname.startsWith('/assistant')) return 'assistant';
  return '';
}

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { favs } = useFavorites();
  const [q, setQ] = useState('');
  const current = activeKey(pathname);

  const goMyFav = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!favs.length) {
      toast('还没有关注的车型，去车型库逛逛吧');
      return;
    }
    router.push('/cars?fav=1');
  };

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <div className="topbar-left">
            <span className="city">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
                <circle cx="12" cy="10" r="2.4" />
              </svg>
              北京
            </span>
            <Link href="/research" className="hide-s">技术档案</Link>
            <Link href="/news" className="hide-s">行业数据</Link>
            <Link href="/tools?tab=loan" className="hide-s">购车计算器</Link>
          </div>
          <div className="topbar-right">
            <span className="hot-tag">冬季整备特辑</span>
            <a href="#" onClick={(e) => { e.preventDefault(); toast('演示站点：账号体系暂未接入'); }}>登录 / 注册</a>
            <a href="#" onClick={goMyFav}>我的关注</a>
          </div>
        </div>
      </div>

      <header className="header">
        <div className="wrap header-main">
          <Link className="logo" href="/">
            <span className="logo-mark">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.3" /><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" /></svg>
            </span>
            <span className="logo-text">
              <b>汽车仓库</b>
              <span>MOTOR DEPOT</span>
            </span>
          </Link>

          <nav className="nav">
            {NAV.map((n) => (
              <Link key={n.key} href={n.href} className={current === n.key ? 'active' : ''}>
                {n.label}
              </Link>
            ))}
          </nav>

          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const keyword = q.trim();
              router.push('/cars' + (keyword ? `?q=${encodeURIComponent(keyword)}` : ''));
            }}
          >
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索车型、品牌，如：汉 DM-i"
              autoComplete="off"
              aria-label="搜索车型"
            />
            <button type="submit" aria-label="搜索">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.6-3.6" />
              </svg>
            </button>
          </form>

          <div className="header-actions">
            <a className="btn btn-ghost" href="#" onClick={goMyFav}>我的关注</a>
            <Link className="btn btn-primary" href="/cars">免费找车</Link>
          </div>
        </div>
      </header>
    </>
  );
}
