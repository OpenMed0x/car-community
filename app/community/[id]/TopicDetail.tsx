'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { baseReplies, baseTopics } from '../shared';
import { PALETTE, nowStamp, useCommunity } from '@/lib/stores';
import { getClassic, getSuper, getUsed } from '@/lib/data';
import { toast } from '@/lib/toast';

export default function TopicDetail({ id }: { id: string }) {
  const { posts, replies, likes, replyLikes, addReply, toggleLike, toggleReplyLike } = useCommunity();
  const [name, setName] = useState('');
  const [content, setContent] = useState('');

  const topic = useMemo(
    () => [...posts, ...baseTopics].find((t) => t.id === id),
    [posts, id]
  );

  const topicReplies = useMemo(
    () => [...baseReplies.filter((r) => r.topicId === id), ...replies.filter((r) => r.topicId === id)],
    [replies, id]
  );

  /* 浏览器本地新建的话题没有构建期 metadata，这里补上标签页标题 */
  useEffect(() => {
    if (!topic) return;
    document.title = `${topic.title} · 汽车仓库`;
  }, [topic]);

  if (!topic) {
    return (
      <main className="wrap topic-page">
        <div className="panel">
          <div className="panel-body">
            <div className="result-empty">
              <p>话题不存在或已被删除</p>
              <Link className="btn btn-ghost" href="/community">
                返回讨论广场
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const liked = likes.includes(topic.id);
  const likeTotal = (topic.likes || 0) + (liked ? 1 : 0);
  const replyTotal = (topic.replies || 0) + replies.filter((r) => r.topicId === id).length;

  const ref = topic.refId
    ? getClassic(topic.refId)
      ? { href: `/legends/classic/${topic.refId}`, name: getClassic(topic.refId)!.name }
      : getSuper(topic.refId)
        ? { href: `/legends/super/${topic.refId}`, name: getSuper(topic.refId)!.name }
        : getUsed(topic.refId)
          ? { href: `/used/${topic.refId}`, name: getUsed(topic.refId)!.title }
          : null
    : null;

  const related = baseTopics
    .filter((x) => x.id !== topic.id && (x.cat === topic.cat || x.featured))
    .slice(0, 6);

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <Link href="/community">技术社区</Link>
            <span>/</span>
            <span>话题详情</span>
          </div>
          <h1>话题详情</h1>
        </div>
      </div>

      <main className="wrap topic-page">
        <div className="topic-layout">
          <section className="topic-main">
            <div className="panel topic-post">
              <div className="panel-body">
                <div className="tp-cat">{topic.cat}</div>
                <h1 className="tp-title">{topic.title}</h1>
                <div className="tp-meta">
                  <span className="who">{topic.author}</span>
                  <span>{topic.date}</span>
                  <span>{Number(topic.views || 0).toLocaleString()} 浏览</span>
                </div>
                <div className="tp-body">
                  {topic.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                {topic.tags.length > 0 && (
                  <div className="tp-tags">
                    {topic.tags.map((tag) => (
                      <Link href={`/community?cat=${encodeURIComponent(tag)}`} key={tag}>
                        #{tag}
                      </Link>
                    ))}
                  </div>
                )}
                {ref && (
                  <Link className="tp-ref" href={ref.href}>
                    查看相关藏品：{ref.name} →
                  </Link>
                )}
                <div className="tp-actions">
                  <button
                    className={`btn btn-ghost like-btn${liked ? ' on' : ''}`}
                    onClick={() => {
                      toggleLike(topic.id);
                      toast(liked ? '已取消认可' : '已标记为有帮助');
                    }}
                  >
                    {liked ? '♥ 已认可 ' : '♡ 有帮助 '}
                    {likeTotal}
                  </button>
                  <Link className="btn btn-ghost" href="/community">
                    返回广场
                  </Link>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>
                  讨论回复 <span>· {replyTotal} 条</span>
                </h3>
              </div>
              <div className="panel-body">
                <div className="reply-list">
                  {topicReplies.length ? (
                    topicReplies.map((r, i) => {
                      const on = replyLikes.includes(r.id);
                      return (
                        <div className="reply-item" key={r.id}>
                          <span className="reply-avatar" style={{ background: r.color || '#25489b' }}>
                            {r.author.charAt(0)}
                          </span>
                          <div>
                            <div className="reply-head">
                              {r.author}
                              <span className="floor">{i + 1} 楼</span>
                              <span className="date">{r.date}</span>
                            </div>
                            <div className="reply-content">{r.content}</div>
                            <button
                              className={`reply-like${on ? ' on' : ''}`}
                              onClick={() => toggleReplyLike(r.id)}
                            >
                              {on ? '♥ 已赞同 ' : '♡ 赞同 '}
                              {(r.likes || 0) + (on ? 1 : 0)}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="result-empty">
                      <p>还没有回复，来发表第一条看法</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>参与讨论</h3>
              </div>
              <form
                className="panel-body"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!content.trim()) {
                    toast('请填写回复内容');
                    return;
                  }
                  addReply({
                    id: 'myr' + Date.now(),
                    topicId: topic.id,
                    author: name.trim() || '匿名车友',
                    color: PALETTE[replies.length % PALETTE.length],
                    date: nowStamp(),
                    content: content.trim(),
                    likes: 0
                  });
                  setContent('');
                  toast('回复已发表');
                }}
              >
                <label className="field">
                  <span>你的称呼</span>
                  <input
                    maxLength={20}
                    placeholder="例如：车辙档案"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>回复内容</span>
                  <textarea
                    rows={4}
                    placeholder="写下你的看法或补充资料"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </label>
                <button className="btn btn-primary" type="submit">
                  发表回复
                </button>
                <p className="field-hint">演示站点：回复与点赞保存在当前浏览器本地。</p>
              </form>
            </div>
          </section>

          <aside className="topic-side">
            <div className="panel">
              <div className="panel-head">
                <h3>话题数据</h3>
              </div>
              <div className="panel-body">
                <div className="stat-grid">
                  <div>
                    <b>{Number(topic.views || 0).toLocaleString()}</b>
                    <span>浏览</span>
                  </div>
                  <div>
                    <b>{likeTotal}</b>
                    <span>认可</span>
                  </div>
                  <div>
                    <b>{replyTotal}</b>
                    <span>回复</span>
                  </div>
                  <div>
                    <b>{String(topic.date).slice(0, 4)}</b>
                    <span>发布年份</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>相关话题</h3>
              </div>
              <div className="panel-body comm-rank">
                {related.map((x) => (
                  <Link href={`/community/${x.id}`} key={x.id}>
                    <span className="num">·</span>
                    <span>{x.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            <Link className="btn btn-ghost btn-block" href="/community">
              返回讨论广场
            </Link>
          </aside>
        </div>
      </main>
    </>
  );
}
