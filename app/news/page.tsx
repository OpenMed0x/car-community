import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import NewsClient from './NewsClient';
import { models, news } from '@/lib/data';
import { priceText } from '@/lib/utils';

export const metadata: Metadata = {
  title: '最新资讯',
  description: '汽车行业数据、新车上市、购车导购与用车知识。'
};

export default function Page() {
  const hot = [...news].sort((a, b) => b.read - a.read).slice(0, 6);
  const rank = [...models].sort((a, b) => b.sales - a.sales).slice(0, 5);

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>资讯</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <h1>最新资讯</h1>
            <span style={{ fontSize: 12, color: '#9aa1ac' }}>共 {news.length} 篇</span>
          </div>
        </div>
      </div>

      <main className="wrap">
        <div className="news-page">
          <div>
            <Suspense fallback={<div style={{ minHeight: '40vh' }} />}>
              <NewsClient />
            </Suspense>
          </div>

          <aside>
            <div className="side-panel">
              <h3>热门阅读</h3>
              <ul className="hot-list">
                {hot.map((n, i) => (
                  <li key={n.id}>
                    <span>{i + 1}</span>
                    <Link href={`/news/${n.id}`}>{n.title}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="side-panel">
              <h3>销量榜</h3>
              <div>
                {rank.map((m, i) => (
                  <Link className="rank-item" href={`/cars/${m.id}`} key={m.id}>
                    <span className="rank-no">{i + 1}</span>
                    <span className="rank-name">{m.name}</span>
                    <span className="rank-price">{priceText(m.priceMin)}万</span>
                  </Link>
                ))}
              </div>
              <Link className="btn btn-ghost btn-block btn-sm" href="/cars?sort=sales" style={{ marginTop: 10 }}>
                完整榜单
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
