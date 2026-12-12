'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { baseReplies, baseTopics, researches, subjectTopics } from './shared';
import { PALETTE, nowStamp, useCommunity } from '@/lib/stores';
import { toast } from '@/lib/toast';

type SortKey = 'latest' | 'hot' | 'featured';

interface TopicLike {
  id: string;
  cat: string;
  title: string;
  author: string;
  color?: string;
  date: string;
  views: number;
  likes: number;
  replies: number;
  sticky?: boolean;
  featured?: boolean;
  summary: string;
  user?: boolean;
}

export default function CommunityClient({ initialCat }: { initialCat: string }) {
  const { posts, replies, likes, addPost } = useCommunity();
  const [cat, setCat] = useState(initialCat);
  const [sort, setSort] = useState<SortKey>('latest');
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', cat: subjectTopics[0], author: '', summary: '', body: '' });

  const topics = useMemo<TopicLike[]>(() => [...posts, ...baseTopics], [posts]);

  const replyCount = (t: TopicLike) =>
    (t.replies || 0) + replies.filter((r) => r.topicId === t.id).length;
  const likeCount = (t: TopicLike) => (t.likes || 0) + (likes.includes(t.id) ? 1 : 0);

  const list = useMemo(() => {
    let arr = topics.filter((t) => {
      if (cat !== '全部' && t.cat !== cat) return false;
      if (keyword && !`${t.title}${t.summary}${t.author}`.toLowerCase().includes(keyword.toLowerCase())) return false;
      return true;
    });
    if (sort === 'featured') arr = arr.filter((t) => t.featured);

    arr = arr.slice().sort((a, b) => {
      if (sort === 'hot') {
        const va = Number(a.views || 0) + likeCount(a) * 30 + replyCount(a) * 12;
        const vb = Number(b.views || 0) + likeCount(b) * 30 + replyCount(b) * 12;
        return vb - va;
      }
      if (sort === 'featured') return likeCount(b) - likeCount(a);
      return String(b.date).localeCompare(String(a.date));
    });

    if (sort === 'latest') {
      // 自己发的帖排最前，其次置顶帖
      arr = arr.sort((a, b) => {
        const pa = a.user ? 2 : a.sticky ? 1 : 0;
        const pb = b.user ? 2 : b.sticky ? 1 : 0;
        return pb - pa;
      });
    }
    return arr;
  }, [topics, cat, keyword, sort, likes, replies]);

  const stats = useMemo(() => {
    const researcherCount: Record<string, number> = {};
    topics.forEach((t) => {
      researcherCount[t.author] = (researcherCount[t.author] || 0) + 2;
    });
    [...baseReplies, ...replies].forEach((r) => {
      researcherCount[r.author] = (researcherCount[r.author] || 0) + 1;
    });
    return {
      topics: topics.length,
      replies: baseReplies.length + replies.length,
      researchers: Object.keys(researcherCount).length,
      archives: researches.length,
      researcherCount
    };
  }, [topics, replies]);

  const hot = [...baseTopics].sort((a, b) => b.views - a.views).slice(0, 6);
  const active = Object.entries(stats.researcherCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const submit = () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast('请填写标题和正文');
      return;
    }
    const summary =
      form.summary.trim() || form.body.slice(0, 64) + (form.body.length > 64 ? '…' : '');
    addPost({
      id: 'my' + Date.now(),
      cat: form.cat,
      title: form.title.trim(),
      author: form.author.trim() || '匿名车友',
      color: PALETTE[posts.length % PALETTE.length],
      date: nowStamp(),
      views: 1,
      likes: 0,
      replies: 0,
      summary,
      body: form.body.split(/\n+/).filter(Boolean),
      tags: [],
      user: true
    });
    setForm({ title: '', cat: subjectTopics[0], author: '', summary: '', body: '' });
    setOpen(false);
    setCat('全部');
    setKeyword('');
    setSort('latest');
    toast('话题已发布，保存在当前浏览器');
  };

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>技术社区</span>
          </div>
          <h1>技术社区</h1>
          <p className="page-sub">
            全球跑车与古董车技术发烧友聚集地。拆发动机、看底盘、读档案，也聊那些还没定论的问题。
          </p>
        </div>
      </div>

      <main className="wrap community-page">
        <div className="comm-hero">
          <div>
            <h2>这里只聊真问题</h2>
            <p>从战前铝制车身到混动 hypercar，把结构、材料与工艺拆开来讲。欢迎带上图纸和数据。</p>
          </div>
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            发起讨论
          </button>
        </div>

        <div className="comm-layout">
          <section className="comm-main">
            <div className="comm-bar">
              <div className="chip-group">
                {['全部', ...subjectTopics].map((c) => (
                  <button key={c} className={`chip${cat === c ? ' on' : ''}`} onClick={() => setCat(c)}>
                    {c}
                  </button>
                ))}
              </div>
              <div className="comm-bar-right">
                <div className="comm-sorts">
                  {(
                    [
                      ['latest', '最新'],
                      ['hot', '热门'],
                      ['featured', '精华']
                    ] as [SortKey, string][]
                  ).map(([k, l]) => (
                    <button key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>
                      {l}
                    </button>
                  ))}
                </div>
                <input
                  className="comm-search"
                  type="search"
                  placeholder="搜索话题"
                  aria-label="搜索话题"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>

            <div className="comm-count">
              共 {list.length} 个话题{keyword ? ` · 关键词「${keyword}」` : ''}
            </div>

            <div className="topic-list">
              {list.length ? (
                list.map((t) => (
                  <Link className="topic-item" href={`/community/${t.id}`} key={t.id}>
                    <span className="topic-avatar" style={{ background: t.color || '#25489b' }}>
                      {t.author.charAt(0)}
                    </span>
                    <div className="topic-body">
                      <h3>
                        {t.sticky && <span className="badge-sticky">置顶</span>}
                        {t.featured && <span className="badge-featured">精华</span>}
                        <span className="topic-cat">{t.cat}</span>
                        {t.title}
                      </h3>
                      <div className="topic-summary">{t.summary}</div>
                      <div className="topic-meta">
                        <span>{t.author}</span>
                        <span>{t.date}</span>
                        <span>{Number(t.views || 0).toLocaleString()} 浏览</span>
                      </div>
                    </div>
                    <div className="topic-stat">
                      <span><b>{replyCount(t)}</b>回复</span>
                      <span><b>{likeCount(t)}</b>点赞</span>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="panel">
                  <div className="result-empty">
                    <p>没有符合条件的话题，换个分类或关键词试试</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <aside className="comm-side">
            <div className="panel">
              <div className="panel-head">
                <h3>社区概览</h3>
              </div>
              <div className="panel-body">
                <div className="stat-grid">
                  <div>
                    <b>{stats.topics}</b>
                    <span>讨论话题</span>
                  </div>
                  <div>
                    <b>{stats.replies}</b>
                    <span>技术回复</span>
                  </div>
                  <div>
                    <b>{stats.researchers}</b>
                    <span>研究者</span>
                  </div>
                  <div>
                    <b>{stats.archives}</b>
                    <span>技术档案</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>
                  热门话题 <span>近 30 天</span>
                </h3>
              </div>
              <div className="panel-body comm-rank">
                {hot.map((t, i) => (
                  <Link href={`/community/${t.id}`} key={t.id}>
                    <span className="num">{i + 1}</span>
                    <span>{t.title}</span>
                    <span>{(t.views / 10000).toFixed(1)} 万</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>活跃研究者</h3>
              </div>
              <div className="panel-body comm-rank">
                {active.map(([name, n], i) => (
                  <div className="comm-rank" key={name}>
                    <button
                      style={{ display: 'contents' }}
                      onClick={() => {
                        setKeyword(name);
                        setCat('全部');
                      }}
                    >
                      <span className="dot" style={{ background: PALETTE[i % PALETTE.length] }} />
                      <span className="who">{name}</span>
                      <span>{n} 次参与</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <Link className="comm-research-entry" href="/research">
              <div className="tool-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 004 21.5z" />
                  <path d="M4 18.5A2.5 2.5 0 016.5 16H20" />
                </svg>
              </div>
              <div>
                <b>技术档案库</b>
                <span>按年代、产地与结构类型索引的专题研究</span>
              </div>
              <em>进入 →</em>
            </Link>
          </aside>
        </div>
      </main>

      <div
        className={`modal-mask${open ? ' show' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        <div className="modal" style={{ width: 'min(560px,calc(100% - 32px))' }}>
          <div className="modal-head">
            <h3>发起讨论</h3>
            <button type="button" aria-label="关闭" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <div className="modal-body">
            <label className="field">
              <span>标题</span>
              <input
                maxLength={80}
                placeholder="写一个明确的标题"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label className="field">
              <span>分类</span>
              <select value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })}>
                {subjectTopics.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>你的称呼</span>
              <input
                maxLength={20}
                placeholder="例如：车辙档案"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </label>
            <label className="field">
              <span>摘要</span>
              <textarea
                rows={2}
                maxLength={140}
                placeholder="一句话说明你想讨论什么"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </label>
            <label className="field">
              <span>正文</span>
              <textarea
                rows={6}
                placeholder="写下你的观点、资料或问题"
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
              />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
                取消
              </button>
              <button type="button" className="btn btn-primary" onClick={submit}>
                发布话题
              </button>
            </div>
            <p className="field-hint">演示站点：话题保存在当前浏览器本地，不会上传到服务器。</p>
          </div>
        </div>
      </div>
    </>
  );
}
