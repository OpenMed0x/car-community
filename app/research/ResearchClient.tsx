'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { coverStyle } from '@/lib/utils';
import { researches } from '@/lib/data';
import type { Research } from '@/lib/data';
import { uniq, wan } from '@/lib/utils';

interface Filters {
  type: string;
  era: string;
  country: string;
}

export default function ResearchClient({ initial }: { initial: Filters }) {
  const types = ['全部', ...uniq(researches.map((r) => r.type))];
  const eras = ['全部', ...uniq(researches.map((r) => r.era))];
  const countries = ['全部', ...uniq(researches.map((r) => r.country))];

  const [f, setF] = useState<Filters>({
    type: types.includes(initial.type) ? initial.type : '全部',
    era: eras.includes(initial.era) ? initial.era : '全部',
    country: countries.includes(initial.country) ? initial.country : '全部'
  });
  const [keyword, setKeyword] = useState('');
  const [detail, setDetail] = useState<Research | null>(null);

  const list = useMemo(
    () =>
      researches.filter((r) => {
        if (f.type !== '全部' && r.type !== f.type) return false;
        if (f.era !== '全部' && r.era !== f.era) return false;
        if (f.country !== '全部' && r.country !== f.country) return false;
        if (keyword && !`${r.title}${r.summary}${r.points.join('')}`.toLowerCase().includes(keyword.toLowerCase()))
          return false;
        return true;
      }),
    [f, keyword]
  );

  const chips = (label: string, values: string[], key: keyof Filters) => (
    <div className="filter-line">
      <span>{label}</span>
      <div className="chip-group">
        {values.map((v) => (
          <button key={v} className={`chip${f[key] === v ? ' on' : ''}`} onClick={() => setF({ ...f, [key]: v })}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <Link href="/community">技术社区</Link>
            <span>/</span>
            <span>技术档案库</span>
          </div>
          <h1>技术档案库</h1>
          <p className="page-sub">
            给技术发烧友看的专题档案：按年代、产地与结构类型索引，把散落的资料整理成可以读的研究。
          </p>
        </div>
      </div>

      <main className="wrap research-page">
        <div className="research-bar">
          <div className="research-filters">
            {chips('类型', types, 'type')}
            {chips('年代', eras, 'era')}
            {chips('产地', countries, 'country')}
          </div>
          <div className="research-search-row">
            <input
              className="comm-search"
              type="search"
              placeholder="搜索专题标题或关键词"
              aria-label="搜索专题"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <span>共 {list.length} 篇专题</span>
          </div>
        </div>

        <div className="research-grid">
          {list.length ? (
            list.map((r) => (
              <article className="research-card" key={r.id} onClick={() => setDetail(r)}>
                <div className="research-cover" style={coverStyle(r.cover)}>
                  <span>{r.type}</span>
                  <b className="cover-era">{r.era}</b>
                </div>
                <div className="body">
                  <h4>{r.title}</h4>
                  <p>{r.summary}</p>
                  <div className="research-meta">
                    <span>
                      {r.era} · {r.country}
                    </span>
                    <span>{wan(r.read)} 万阅读</span>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="panel" style={{ gridColumn: '1/-1' }}>
              <div className="result-empty">
                <p>没有符合条件的专题，试试重置筛选</p>
              </div>
            </div>
          )}
        </div>
      </main>

      <div
        className={`modal-mask${detail ? ' show' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDetail(null);
        }}
      >
        <div className="modal" style={{ width: 'min(720px,calc(100% - 32px))' }}>
          <div className="modal-head">
            <h3>{detail?.title}</h3>
            <button type="button" aria-label="关闭" onClick={() => setDetail(null)}>
              ×
            </button>
          </div>
          <div className="modal-body" style={{ maxHeight: '70vh', overflow: 'auto' }}>
            {detail && (
              <>
                <div className="rs-meta-line">
                  {detail.type} · {detail.era} · {detail.country} · {detail.author} · {detail.date}
                </div>
                <div
                  className="research-cover"
                  style={coverStyle(detail.cover, { height: 130, borderRadius: 0 })}
                />
                <div className="rs-body">
                  <p>{detail.summary}</p>
                </div>
                <ul className="rs-points">
                  {detail.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="rs-body">
                  {detail.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
