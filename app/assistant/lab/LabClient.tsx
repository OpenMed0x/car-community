'use client';

/* =========================================================
   RSI 实验室：基因组、评估用例、进化历史与回滚
   ========================================================= */

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Genome {
  version: number;
  label: string;
  parent?: number;
  createdAt: string;
  rationale: string;
  systemExtra: string;
  toolHints: Record<string, string>;
  temperature: number;
  topK: number;
}

interface CaseScore {
  id: string;
  question: string;
  tag: string;
  score: number;
  toolHit: number;
  factHit: number;
  numeric: number;
  usedTools: string[];
  answer: string;
  ms: number;
  status?: 'ok' | 'timeout' | 'error';
  sampleScores?: number[];
  note?: string;
}

interface EvalReport {
  score: number;
  cases: CaseScore[];
  ms: number;
  version: number;
}

interface Run {
  id: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'baseline' | 'proposing' | 'evaluating' | 'done' | 'failed';
  progress: string;
  partial?: CaseScore[];
  partialPhase?: 'baseline' | 'candidate';
  baseline?: EvalReport;
  candidate?: EvalReport;
  proposed?: { rationale: string; diff: string[] };
  accepted?: boolean;
  reason?: string;
  error?: string;
}

interface RsiData {
  current: Genome;
  history: Genome[];
  runs: Run[];
  running: boolean;
  cases: { id: string; question: string; tag: string; expectTools: string[]; weight: number }[];
}

const STATE_LABEL: Record<string, string> = {
  running: '准备中',
  baseline: '基线评估',
  proposing: '提案变异',
  evaluating: '候选复评',
  done: '已完成',
  failed: '失败'
};

export default function LabClient() {
  const [data, setData] = useState<RsiData | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [draft, setDraft] = useState({ systemExtra: '', temperature: 0.3, topK: 4 });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    const r = await fetch('/api/assistant/rsi');
    if (!r.ok) return;
    const d = (await r.json()) as RsiData;
    setData(d);
    return d;
  }, []);

  const stopPoll = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const poll = useCallback(() => {
    stopPoll();
    timer.current = setInterval(async () => {
      const d = await load();
      const run = d?.runs?.find((r) => r.status !== 'done' && r.status !== 'failed') || d?.runs?.[0];
      if (!d?.running) {
        stopPoll();
        setBusy(false);
        if (run?.status === 'done') setMsg(run.accepted ? '候选基因组被采纳，已生效' : '候选未达阈值 0.008，保留原基因组');
        if (run?.status === 'failed') setMsg(`进化失败：${run.error || '未知错误'}`);
      }
    }, 2500);
  }, [load, stopPoll]);

  useEffect(() => {
    void load().then((d) => {
      if (!d) return;
      setDraft({ systemExtra: d.current.systemExtra, temperature: d.current.temperature, topK: d.current.topK });
      /* 打开页面时若已有进化在跑，直接接上进度轮询 */
      if (d.running) {
        setBusy(true);
        setMsg('这一轮还在跑，进度会实时刷新（每几秒一次）');
        poll();
      }
    });
  }, [load, poll]);

  useEffect(() => stopPoll, [stopPoll]);

  const evolve = async () => {
    setBusy(true);
    setMsg('已启动一轮进化：先跑基线评估，再让模型提案并复评…');
    const r = await fetch('/api/assistant/rsi', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'evolve' })
    });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error || '启动失败');
      setBusy(false);
      return;
    }
    await load();
    poll();
  };

  const rollback = async (version: number) => {
    setBusy(true);
    const r = await fetch('/api/assistant/rsi', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'rollback', version })
    });
    const j = await r.json();
    setMsg(j.message || (j.error ?? ''));
    await load();
    setBusy(false);
  };

  const savePatch = async () => {
    setBusy(true);
    const r = await fetch('/api/assistant/rsi', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: 'patch',
        systemExtra: draft.systemExtra,
        temperature: draft.temperature,
        topK: draft.topK,
        rationale: '人工编辑（实验室）'
      })
    });
    const j = await r.json();
    setMsg(j.ok ? `已保存为 v${j.genome.version}` : j.error || '保存失败');
    await load();
    setBusy(false);
  };

  if (!data) {
    return (
      <div className="wrap" style={{ padding: '60px 0', color: 'var(--ink-4)' }}>
        正在读取基因组…
      </div>
    );
  }

  const live = data.runs.find((r) => r.status !== 'done' && r.status !== 'failed') || data.runs[0];
  const running = data.running || (!!live && live.status !== 'done' && live.status !== 'failed');

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <Link href="/assistant">AI 助手</Link>
            <span>/</span>
            <span>RSI 实验室</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ marginRight: 'auto' }}>
              <h1>RSI 实验室</h1>
              <p className="page-sub">
                递归自我改进：固定评估集打分 → 模型分析失败用例并提案变异 → 复评，只有更优才采纳，随时可回滚。
              </p>
            </div>
            <button className="btn btn-primary" type="button" onClick={evolve} disabled={busy || running}>
              {running ? '进化中…' : '跑一轮进化'}
            </button>
          </div>
        </div>
      </div>

      <div className="wrap lab-grid">
        <div>
          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="panel-head">
              <h3>
                当前基因组 <span>v{data.current.version} · {data.current.label}</span>
              </h3>
            </div>
            <div className="panel-body">
              <div className="genome-field">
                <div className="k">进化理由</div>
                <div className="v">{data.current.rationale}</div>
              </div>
              <div className="genome-field">
                <div className="k">System 附加指令</div>
                <div className="genome-extra">{data.current.systemExtra || '（空）'}</div>
              </div>
              <div className="genome-field">
                <div className="k">工具使用提示（{Object.keys(data.current.toolHints).length} 条）</div>
                <div className="v">
                  {Object.entries(data.current.toolHints).length
                    ? Object.entries(data.current.toolHints).map(([k, v]) => (
                        <div key={k}>
                          <code style={{ color: 'var(--gold)' }}>{k}</code>：{v}
                        </div>
                      ))
                    : '（未设置，本次进化会尝试补充）'}
                </div>
              </div>
              <div className="genome-field">
                <div className="k">解码参数</div>
                <div className="v">
                  temperature {data.current.temperature} · 记忆检索 topK {data.current.topK}
                </div>
              </div>

              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: 'pointer', fontSize: 12, color: 'var(--ink-3)' }}>人工编辑当前基因组</summary>
                <div style={{ marginTop: 10 }}>
                  <textarea
                    className="genome-extra"
                    style={{ width: '100%', minHeight: 110, resize: 'vertical' }}
                    value={draft.systemExtra}
                    onChange={(e) => setDraft({ ...draft, systemExtra: e.target.value })}
                  />
                  <div style={{ display: 'flex', gap: 10, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <label style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                      temperature
                      <input
                        type="number"
                        step="0.05"
                        min={0}
                        max={1}
                        value={draft.temperature}
                        onChange={(e) => setDraft({ ...draft, temperature: Number(e.target.value) })}
                        style={{ width: 70, marginLeft: 6 }}
                      />
                    </label>
                    <label style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                      topK
                      <input
                        type="number"
                        min={1}
                        max={8}
                        value={draft.topK}
                        onChange={(e) => setDraft({ ...draft, topK: Number(e.target.value) })}
                        style={{ width: 60, marginLeft: 6 }}
                      />
                    </label>
                    <button className="btn btn-ghost btn-sm" type="button" onClick={savePatch} disabled={busy}>
                      保存为新版本
                    </button>
                  </div>
                </div>
              </details>

              {msg && <div className="ai-note" style={{ marginTop: 12 }}>{msg}</div>}
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="panel-head">
              <h3>
                进化记录 <span>共 {data.runs.length} 轮</span>
              </h3>
            </div>
            <div className="panel-body">
              {!data.runs.length && <p style={{ fontSize: 12.5, color: 'var(--ink-4)' }}>还没有跑过。点右上角「跑一轮进化」，用本地模型跑 5 个评估用例。</p>}
              {data.runs.map((run) => {
                const isLive = run.status !== 'done' && run.status !== 'failed';
                return (
                <div className="run-item" key={run.id}>
                  <div className="hd">
                    <span className={`state ${run.status}`}>{STATE_LABEL[run.status] || run.status}</span>
                    <span style={{ color: 'var(--ink-4)', fontSize: 11 }}>{run.startedAt.slice(5, 16).replace('T', ' ')}</span>
                    {run.baseline && <span>基线 <b style={{ color: 'var(--ink-2)' }}>{run.baseline.score.toFixed(3)}</b></span>}
                    {run.candidate && <span>候选 <b style={{ color: 'var(--gold)' }}>{run.candidate.score.toFixed(3)}</b></span>}
                    {run.accepted !== undefined && (
                      <span style={{ color: run.accepted ? 'var(--green)' : 'var(--red)' }}>{run.accepted ? '已采纳' : '未采纳'}</span>
                    )}
                    {isLive && <span className="ai-live"><i className="dot" />{run.progress}</span>}
                  </div>

                  {run.reason && <div className="diff">{run.reason}</div>}
                  {run.error && <div className="diff" style={{ color: 'var(--red)' }}>{run.error}</div>}

                  {run.proposed?.diff?.length ? (
                    <div className="diff">
                      变更：{run.proposed.diff.map((d) => <div key={d}>· {d}</div>)}
                      {run.proposed.rationale && <div style={{ color: 'var(--ink-4)' }}>理由：{run.proposed.rationale}</div>}
                    </div>
                  ) : null}

                  {run.baseline && (
                    <div style={{ marginTop: 8 }}>
                      {run.baseline.cases.map((c) => {
                        const cand = run.candidate?.cases.find((x) => x.id === c.id);
                        const bad = c.status && c.status !== 'ok';
                        return (
                          <div className="score-bar" key={c.id}>
                            <span className="lab">{c.tag}</span>
                            <span className="track">
                              <i style={{ width: `${Math.round(c.score * 100)}%` }} />
                            </span>
                            <span className="num" title={c.sampleScores?.length ? `多次采样：${c.sampleScores.map((x) => x.toFixed(2)).join(' / ')}` : undefined}>
                              {bad ? '—' : c.score.toFixed(2)}
                            </span>
                            {bad && <span className="num" style={{ color: 'var(--red)' }}>{c.status === 'timeout' ? '超时' : '失败'}</span>}
                            {cand && !bad && (
                              <span className="num" style={{ color: cand.score >= c.score ? 'var(--green)' : 'var(--red)' }}>
                                → {cand.score.toFixed(2)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 进行中：把已经跑完的用例实时画出来 */}
                  {isLive && !!run.partial?.length && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 11, color: 'var(--ink-4)', marginBottom: 4 }}>
                        {run.partialPhase === 'candidate' ? '候选复评' : '基线评估'}已出分
                      </div>
                      {run.partial.map((c) => (
                        <div className="score-bar" key={`${c.id}-live`}>
                          <span className="lab">{c.tag}</span>
                          <span className="track">
                            <i style={{ width: `${Math.round(c.score * 100)}%` }} />
                          </span>
                          <span className="num">{c.score.toFixed(2)}</span>
                          <span className="num" style={{ color: 'var(--ink-4)', fontSize: 11 }}>
                            {(c.ms / 1000).toFixed(0)}s
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="panel-head">
              <h3>评估用例</h3>
            </div>
            <div className="panel-body">
              <p style={{ fontSize: 12, color: 'var(--ink-4)', marginBottom: 10, lineHeight: 1.8 }}>
                打分是确定性的：工具命中 45% + 关键事实 30% + 数值精度 25%，工具报错与空回答扣分。
              </p>
              {data.cases.map((c) => (
                <div className="mem-item" key={c.id}>
                  <span style={{ color: 'var(--ink-2)' }}>{c.question}</span>
                  <div className="m-meta">
                    <span className="tagy">{c.tag}</span>
                    <span>期望工具 {c.expectTools.join(' / ')}</span>
                    <span>权重 {c.weight}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 0 }}>
            <div className="panel-head">
              <h3>
                历史版本 <span>{data.history.length} 个可回滚</span>
              </h3>
            </div>
            <div className="panel-body">
              {!data.history.length && <p style={{ fontSize: 12.5, color: 'var(--ink-4)' }}>还没有历史版本。每次采纳或人工编辑都会留档。</p>}
              {data.history.map((g) => (
                <div className="hist-item" key={g.version}>
                  <span className="v">v{g.version}</span>
                  <span className="r">{g.rationale.slice(0, 46)}</span>
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => rollback(g.version)} disabled={busy}>
                    回滚
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
