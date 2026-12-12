'use client';

/* =========================================================
   AI 助手前端：流式对话 + 工具时间线 + 记忆面板 + MCP 指引
   ========================================================= */

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface ToolCall {
  name: string;
  title: string;
  args: Record<string, unknown>;
  ok?: boolean;
  text?: string;
  ms?: number;
  cached?: boolean;
}

interface SourceRef {
  label: string;
  href: string;
  kind: string;
}

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tools: ToolCall[];
  notes: { kind: 'memory' | 'guard' | 'write'; text: string }[];
  /** 模型思考过程（qwen3.5 的 think 流），折叠显示 */
  think?: string;
  /** 回答引用的站内条目，渲染成可点来源 */
  refs?: SourceRef[];
  streaming?: boolean;
  ms?: number;
}

interface Status {
  ai: { up: boolean; host: string; chatModel: string; embedModel: string; error?: string };
  config: { model: string; embedModel: string; maxToolSteps: number; dataDir: string; think?: boolean };
  tools: { name: string; title: string; useWhen: string }[];
  cache?: { size: number; hits: number; misses: number; hitRate: number };
  genomeHistory?: number;
  genome: { version: number; label: string; systemExtra: string } | null;
}

interface MemData {
  facts: { id: string; text: string; tags: string[]; source: string; ts: string; hasVec: boolean }[];
  sessions: { id: string; turns: number; updatedAt: string; preview: string }[];
}

const SUGGESTS = [
  '北京 25 万以内有什么值得买的 SUV？',
  '帮我算 23 万、首付 30%、3 年、年利率 4.5% 的月供',
  '2022 年 Model Y 跑了 4.5 万公里现在值多少？',
  '站里有关于干式油底壳的技术讨论吗？',
  '法拉利 F40 和 250 GTO 哪台更稀有？'
];

function renderRich(text: string) {
  const html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    /* 标题行：### 小标题 → 加粗独占一行 */
    .replace(/^#{1,4}\s*(.+)$/gm, '<strong style="display:block;margin:6px 0 2px">$1</strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  return { __html: html };
}

let seq = 0;
const uid = () => `m${Date.now()}_${seq++}`;

export default function AssistantClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'memory' | 'tools' | 'mcp'>('memory');
  const [mem, setMem] = useState<MemData>({ facts: [], sessions: [] });
  const [memDraft, setMemDraft] = useState({ text: '', tags: '' });
  const [useMemory, setUseMemory] = useState(true);
  const [sessionId, setSessionId] = useState('default');
  const [copied, setCopied] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/assistant/status')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  const loadMem = useCallback(() => {
    fetch('/api/assistant/memory')
      .then((r) => r.json())
      .then((d: MemData) => setMem(d))
      .catch(() => setMem({ facts: [], sessions: [] }));
  }, []);
  useEffect(loadMem, [loadMem]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [msgs]);

  const patchLast = (fn: (m: Msg) => Msg) =>
    setMsgs((prev) => {
      const next = [...prev];
      const last = next[next.length - 1];
      if (last && last.role === 'assistant') next[next.length - 1] = fn(last);
      return next;
    });

  const send = async (text: string, opts: { regenerate?: boolean } = {}) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    setBusy(true);
    const aiMsg: Msg = { id: uid(), role: 'assistant', content: '', tools: [], notes: [], streaming: true };
    if (opts.regenerate) {
      /* 重新生成：替换掉上一条回答，不新增用户气泡 */
      setMsgs((p) => (p[p.length - 1]?.role === 'assistant' ? [...p.slice(0, -1), aiMsg] : [...p, aiMsg]));
    } else {
      const userMsg: Msg = { id: uid(), role: 'user', content: q, tools: [], notes: [] };
      setMsgs((p) => [...p, userMsg, aiMsg]);
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: q, sessionId, memory: useMemory, ...(opts.regenerate ? { regenerate: true } : {}) }),
        signal: ctrl.signal
      });
      if (!res.body) throw new Error('没有响应流');
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let acc = '';
      let think = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() || '';
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith('data:')) continue;
          let e: Record<string, unknown>;
          try {
            e = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          const t = e.type as string;
          if (t === 'thinking') {
            think += String(e.text || '');
            const snap = think;
            patchLast((m) => ({ ...m, think: snap }));
          } else if (t === 'content') {
            acc += String(e.text || '');
            const snapshot = acc;
            patchLast((m) => ({ ...m, content: snapshot }));
          } else if (t === 'tool_start') {
            const tl = e.tool as ToolCall;
            patchLast((m) => ({ ...m, tools: [...m.tools, { name: tl.name, title: tl.title || tl.name, args: tl.args || {} }] }));
          } else if (t === 'tool_result') {
            const tr = e.tool as ToolCall;
            patchLast((m) => {
              const tools = [...m.tools];
              for (let i = tools.length - 1; i >= 0; i--) {
                if (tools[i].name === tr.name && tools[i].ok === undefined) {
                  tools[i] = { ...tools[i], ok: tr.ok, text: tr.text, ms: tr.ms };
                  break;
                }
              }
              return { ...m, tools };
            });
          } else if (t === 'memory') {
            const hits = (e.hits as { text: string; score: number }[]) || [];
            if (hits.length) {
              patchLast((m) => ({
                ...m,
                notes: [...m.notes, { kind: 'memory', text: `召回 ${hits.length} 条长期记忆：${hits.map((h) => h.text.slice(0, 28)).join('；')}` }]
              }));
            }
          } else if (t === 'memory_write') {
            const f = e.fact as { text: string } | null;
            if (f) {
              patchLast((m) => ({ ...m, notes: [...m.notes, { kind: 'write', text: `已写入长期记忆：${f.text.slice(0, 40)}` }] }));
              loadMem();
            }
          } else if (t === 'guard_retry') {
            patchLast((m) => ({ ...m, notes: [...m.notes, { kind: 'guard', text: String(e.text || '已修正') }] }));
          } else if (t === 'done') {
            const finalAnswer = String(e.answer || '');
            const stats = e.stats as { ms?: number } | undefined;
            const refs = (e.refs as SourceRef[] | undefined) || [];
            patchLast((m) => ({
              ...m,
              content: finalAnswer || m.content,
              refs,
              streaming: false,
              ms: stats?.ms ?? m.ms
            }));
          } else if (t === 'error') {
            patchLast((m) => ({ ...m, content: `⚠️ ${e.text}\n\n请确认本地 Ollama 已启动且模型可用。`, streaming: false }));
          }
        }
      }
      patchLast((m) => ({ ...m, streaming: false }));
    } catch (e) {
      const aborted = e instanceof Error && e.name === 'AbortError';
      patchLast((m) => ({
        ...m,
        streaming: false,
        content: m.content || (aborted ? '（已停止）' : `请求失败：${e instanceof Error ? e.message : String(e)}`)
      }));
    } finally {
      setBusy(false);
      abortRef.current = null;
      loadMem();
    }
  };

  const addFact = async () => {
    const text = memDraft.text.trim();
    if (!text) return;
    await fetch('/api/assistant/memory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, tags: memDraft.tags.split(/[,，\s]+/).filter(Boolean) })
    });
    setMemDraft({ text: '', tags: '' });
    loadMem();
  };

  const delFact = async (id: string) => {
    await fetch(`/api/assistant/memory?id=${id}`, { method: 'DELETE' });
    loadMem();
  };


  /** 重跑最后一条提问（会覆盖上一轮会话记录） */
  const regenerate = () => {
    if (busy) return;
    const last = msgs[msgs.length - 1];
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
    if (!lastUser || last?.role !== 'assistant' || last.streaming) return;
    void send(lastUser.content, { regenerate: true });
  };
  const newSession = () => {
    setSessionId(`s_${Date.now().toString(36)}`);
    setMsgs([]);
  };

  const mcpConfig = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            'motor-depot': {
              command: 'node',
              args: ['<项目绝对路径>/mcp/server.mjs'],
              env: { BASE_URL: 'http://127.0.0.1:3000' }
            }
          }
        },
        null,
        2
      ),
    []
  );

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>AI 助手</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ marginRight: 'auto' }}>
              <h1>AI 汽车助手</h1>
              <p className="page-sub">
                本地 qwen3.5 + 站内 15 个工具 + 长期记忆 + 沙箱计算；同一套工具通过 MCP 对外开放。
              </p>
            </div>
            <Link className="btn btn-ghost btn-sm" href="/assistant/lab">
              RSI 实验室 →
            </Link>
          </div>
        </div>
      </div>

      <div className="wrap ai-shell">
        <section className="ai-chat">
          <div className="ai-chat-head">
            <h2>对话</h2>
            <span className={`ai-badge ${status?.ai.up ? 'ok' : 'bad'}`}>
              {status ? (status.ai.up ? `${status.ai.chatModel} · 在线` : '模型离线') : '检测中…'}
            </span>
            <span className="ai-badge">记忆 {mem.facts.length}</span>
            {status?.genome && <span className="ai-badge">基因组 v{status.genome.version}</span>}
            <button className="btn btn-ghost btn-sm" onClick={newSession} type="button">
              新会话
            </button>
          </div>

          <div className="ai-log" ref={logRef}>
            {!msgs.length && (
              <div className="ai-empty">
                <b>问车、算账、找资料，都在这</b>
                助手只使用站内数据作答，会调用工具取真实价格与车源；<br />
                复杂计算交给沙箱执行；你说过的预算与偏好会进入长期记忆。
                <div className="ai-suggests">
                  {SUGGESTS.map((s) => (
                    <button key={s} className="chip" type="button" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((m, mi) => (
              <div className={`msg ${m.role}`} key={m.id}>
                <span className="msg-avatar">{m.role === 'user' ? '你' : 'AI'}</span>
                <div className="msg-body">
                  {!!m.notes.length && (
                    <div>
                      {m.notes.map((n, i) => (
                        <div className={`ai-note${n.kind === 'guard' ? ' warn' : ''}`} key={i}>
                          {n.kind === 'memory' ? '记忆 · ' : n.kind === 'write' ? '记忆写入 · ' : '校正 · '}
                          {n.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {!!m.think && (
                    <details className="think-row">
                      <summary>
                        <span className="nm">思考</span>
                        <span>{m.streaming ? '模型正在推理（qwen3.5 think）' : `${m.think.length} 字推理过程`}</span>
                        {m.streaming && (
                          <span className="ai-live">
                            <i className="dot" />
                          </span>
                        )}
                      </summary>
                      <pre>{m.think}</pre>
                    </details>
                  )}

                  {!!m.tools.length && (
                    <div className="ai-tools">
                      {m.tools.map((t, i) => (
                        <details className="tool-row" key={`${t.name}-${i}`}>
                          <summary>
                            <span className="nm">{t.name}</span>
                            <span>{t.title}</span>
                            {t.ok === undefined ? (
                              <span className="ai-live">
                                <i className="dot" />
                                调用中
                              </span>
                            ) : t.ok ? (
                              <span className="ok">✓</span>
                            ) : (
                              <span className="bad">✗</span>
                            )}
                            {t.cached && <span className="ms">缓存</span>}
                            {t.ms !== undefined && <span className="ms">{t.ms}ms</span>}
                          </summary>
                          <pre>
                            参数 {JSON.stringify(t.args)}
                            {'\n'}
                            {t.text || '（等待结果）'}
                          </pre>
                        </details>
                      ))}
                    </div>
                  )}

                  <div className="msg-bubble">
                    {m.content ? (
                      <div dangerouslySetInnerHTML={renderRich(m.content)} />
                    ) : m.streaming ? (
                      <span className="ai-live">
                        <i className="dot" />
                        正在检索站内数据…
                      </span>
                    ) : (
                      '（无内容）'
                    )}
                  </div>
                  {!!m.refs?.length && (
                    <div className="ai-refs">
                      <span className="lb">来源</span>
                      {m.refs.map((r) => (
                        <Link className="ref" href={r.href} key={r.href} title={`${r.kind} · ${r.label}`}>
                          <span className="k">{r.kind}</span>
                          {r.label}
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.role === 'assistant' && !m.streaming && m.content && (
                    <div className="msg-meta">
                      {m.tools.length ? `${m.tools.length} 次工具调用` : '未调用工具'}
                      {m.ms ? ` · ${(m.ms / 1000).toFixed(1)}s` : ''}
                      {mi === msgs.length - 1 && (
                        <button className="regen" type="button" onClick={regenerate} disabled={busy}>
                          重新生成
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="ai-composer">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="例：预算 25 万，北京，通勤为主偶尔跑山，想要后驱；顺便算一下月供。"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send(input);
                }
              }}
            />
            <div className="ai-composer-bar">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink-3)' }}>
                <input type="checkbox" checked={useMemory} onChange={(e) => setUseMemory(e.target.checked)} />
                使用长期记忆
              </label>
              <span className="grow">Enter 发送 · Shift+Enter 换行 · 会话 {sessionId}</span>
              {busy ? (
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => abortRef.current?.abort()}>
                  停止
                </button>
              ) : (
                <button className="btn btn-primary btn-sm" type="button" onClick={() => void send(input)}>
                  发送
                </button>
              )}
            </div>
          </div>
        </section>

        <aside className="ai-side">
          <div className="panel" style={{ marginBottom: 0 }}>
            <div className="ai-tabs">
              {(['memory', 'tools', 'mcp'] as const).map((k) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} type="button">
                  {k === 'memory' ? '记忆' : k === 'tools' ? '工具' : 'MCP'}
                </button>
              ))}
            </div>

            {tab === 'memory' && (
              <div className="ai-pane">
                <div style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 6 }}>
                  长期事实 {mem.facts.length} 条 · 向量索引 {mem.facts.filter((f) => f.hasVec).length} 条
                </div>
                {mem.facts.length ? (
                  mem.facts.map((f) => (
                    <div className="mem-item" key={f.id}>
                      {f.text}
                      <div className="m-meta">
                        {f.tags.map((t) => (
                          <span className="tagy" key={t}>
                            #{t}
                          </span>
                        ))}
                        <span>{f.ts.slice(0, 16).replace('T', ' ')}</span>
                        <span>{f.hasVec ? 'vec' : 'kw'}</span>
                        <button type="button" onClick={() => delFact(f.id)} aria-label="删除">
                          ×
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: 12.5, color: 'var(--ink-4)' }}>还没有长期记忆。对话里说出预算、城市、在开的车就会自动记住。</p>
                )}

                <div className="mem-form">
                  <input
                    placeholder="手动记一条，例如：预算 30 万，偏好自吸发动机"
                    value={memDraft.text}
                    onChange={(e) => setMemDraft({ ...memDraft, text: e.target.value })}
                  />
                  <input
                    placeholder="标签（可选，空格分隔）"
                    value={memDraft.tags}
                    onChange={(e) => setMemDraft({ ...memDraft, tags: e.target.value })}
                  />
                  <button className="btn btn-primary btn-sm" type="button" onClick={addFact}>
                    写入记忆
                  </button>
                </div>

                {!!mem.sessions.length && (
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 6 }}>最近会话</div>
                    {mem.sessions.slice(0, 6).map((s) => (
                      <div className="mem-item" key={s.id}>
                        <span style={{ color: 'var(--ink-3)' }}>{s.preview || '(空会话)'}</span>
                        <div className="m-meta">
                          <span>{s.id}</span>
                          <span>{s.turns} 轮</span>
                          <button type="button" onClick={() => setSessionId(s.id)}>
                            继续
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'tools' && (
              <div className="ai-pane">
                <div style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 8 }}>
                  共 {status?.tools.length || 0} 个工具 · 与 MCP 同源
                </div>
                {(status?.tools || []).map((t) => (
                  <button className="tool-list-item" key={t.name} type="button" onClick={() => send(`请用 ${t.name} 帮我示范一次调用`)}>
                    <code>{t.name}</code> {t.title}
                    <span>{t.useWhen}</span>
                  </button>
                ))}
              </div>
            )}

            {tab === 'mcp' && (
              <div className="ai-pane">
                <div style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.8 }}>
                  stdio MCP server 把同一批工具交给 Claude Desktop / Cursor / Cline 使用。先在项目根目录启动站点，再让客户端执行：
                </div>
                <div className="mcp-code">{'cd <项目路径>\nBASE_URL=http://127.0.0.1:3000 \\\nnpm run mcp'}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', margin: '8px 0 4px' }}>
                  客户端配置（claude_desktop_config.json 等）：
                </div>
                <div className="mcp-code">{mcpConfig}</div>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => copy(mcpConfig, 'mcp')}>
                  {copied === 'mcp' ? '已复制' : '复制配置'}
                </button>
                <div className="ai-note" style={{ marginTop: 12 }}>
                  工具清单端点：<code>/api/mcp/tools</code> · 调用端点：<code>/api/mcp/call</code>
                </div>
              </div>
            )}
          </div>

          <div className="panel" style={{ marginBottom: 0 }}>
            <div className="panel-head">
              <h3>运行时</h3>
            </div>
            <div className="panel-body" style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 2 }}>
              <div>
                对话模型 <b style={{ color: 'var(--gold)' }}>{status?.ai.chatModel || '—'}</b>
              </div>
              <div>
                嵌入模型 <b style={{ color: 'var(--gold)' }}>{status?.ai.embedModel || '—'}</b>
              </div>
              <div>Ollama {status?.ai.host || '—'}</div>
              <div>工具步数上限 {status?.config.maxToolSteps ?? '—'}</div>
              <div>数据目录 {status?.config.dataDir || '—'}/memory、/rsi</div>
              <div>思考过程 {status?.config.think ? '已开启（回答更慢，可看推理）' : '关闭（AI_THINK=1 可开）'}</div>
              <div>
                工具缓存 {status?.cache ? `${status.cache.size} 条 · 命中率 ${Math.round(status.cache.hitRate * 100)}%` : '—'}
              </div>
              {status?.ai.error && <div style={{ color: 'var(--red)' }}>{status.ai.error}</div>}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
