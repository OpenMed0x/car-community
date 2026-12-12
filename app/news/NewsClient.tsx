'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { news } from '@/lib/data';
import { coverStyle, uniq, wan } from '@/lib/utils';

export default function NewsClient() {
  const sp = useSearchParams();
  const cats = ['全部', ...uniq(news.map((n) => n.cat))];
  const initial = sp.get('cat') || '全部';
  const [cat, setCat] = useState(cats.includes(initial) ? initial : '全部');

  const list = useMemo(() => news.filter((n) => cat === '全部' || n.cat === cat), [cat]);

  return (
    <>
      <div className="news-cats">
        {cats.map((c) => (
          <button key={c} className={`tab${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="news-cards">
        {list.map((n) => (
          <Link className="news-card" href={`/news/${n.id}`} key={n.id}>
            <div className="cover" style={coverStyle(n.cover)}>
              <span className="cover-word">{n.cat}</span>
              <span className="cat">{n.cat}</span>
            </div>
            <div className="body">
              <h3>{n.title}</h3>
              <p>{n.summary}</p>
              <div className="meta">
                <span>{n.date}</span>
                <span>{wan(n.read)} 万阅读</span>
                <span>{n.author.split('·').pop()!.trim()}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
