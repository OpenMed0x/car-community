import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { models, news } from '@/lib/data';
import { coverStyle, priceText, wan } from '@/lib/utils';

interface Params {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return news.map((n) => ({ id: n.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const n = news.find((x) => x.id === id);
  if (!n) return { title: '文章不存在' };
  return { title: n.title, description: n.summary };
}

export default async function ArticlePage({ params }: Params) {
  const { id } = await params;
  const n = news.find((x) => x.id === id);
  if (!n) notFound();

  const related = news.filter((x) => x.id !== n.id).slice(0, 3);
  const hot = [...news].sort((a, b) => b.read - a.read).slice(0, 6);
  const rank = [...models].sort((a, b) => b.sales - a.sales).slice(0, 5);

  const tagList = ['新能源', '行业观察', '购车指南'];
  if (!tagList.includes(n.cat)) tagList.push(n.cat);

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <Link href="/news">资讯</Link>
            <span>/</span>
            <span>{n.cat}</span>
          </div>
        </div>
      </div>

      <main className="wrap" style={{ paddingTop: 22 }}>
        <div className="news-page" style={{ paddingTop: 0 }}>
          <div>
            <article className="article">
              <span className="cat" style={{ fontSize: 12, color: '#d81e06', background: '#fff2f0', padding: '3px 10px', borderRadius: 5 }}>
                {n.cat}
              </span>
              <h1 style={{ marginTop: 14 }}>{n.title}</h1>
              <div className="meta">
                <span>{n.date}</span>
                <span>{n.author}</span>
                <span>{wan(n.read)} 万阅读</span>
                <span>评论 {(n.read % 300) + 12}</span>
              </div>
              <p className="lead">{n.summary}</p>

              {n.body.map((p, i) => (
                <div key={i}>
                  <p>{p}</p>
                  {i === 1 && (
                    <div className="fig" style={coverStyle(n.cover)}>
                      <b>{n.fig.v}</b>
                      <span>{n.fig.l}</span>
                    </div>
                  )}
                </div>
              ))}

              <div className="tags">
                {tagList.map((t) => (
                  <Link href={`/news?cat=${encodeURIComponent(t)}`} key={t}>
                    #{t}
                  </Link>
                ))}
              </div>

              <div
                style={{
                  marginTop: 28,
                  paddingTop: 18,
                  borderTop: '1px solid #f1f3f6',
                  fontSize: 12,
                  color: '#9aa1ac'
                }}
              >
                免责声明：本文为演示内容，数据与观点均为示例，不构成任何投资或购买建议。
              </div>
            </article>

            <div className="section-head" style={{ margin: '30px 0 14px' }}>
              <div>
                <h2 style={{ fontSize: 19 }}>相关阅读</h2>
              </div>
              <Link className="more" href="/news">
                全部资讯 →
              </Link>
            </div>
            <div className="news-list" style={{ padding: '2px 18px' }}>
              {related.map((r) => (
                <Link className="news-row" href={`/news/${r.id}`} key={r.id}>
                  <div className="txt">
                    <h4>{r.title}</h4>
                    <div className="meta">
                      <span>{r.cat}</span>
                      <span>{r.date}</span>
                      <span>{wan(r.read)} 万阅读</span>
                    </div>
                  </div>
                  <div className="thumb" style={coverStyle(r.cover)}>
                    {r.cat}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <aside>
            <div className="side-panel">
              <h3>热门阅读</h3>
              <ul className="hot-list">
                {hot.map((x, i) => (
                  <li key={x.id}>
                    <span>{i + 1}</span>
                    <Link href={`/news/${x.id}`}>{x.title}</Link>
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
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}

export const dynamicParams = false;
