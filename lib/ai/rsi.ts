/* =========================================================
   RSI：递归自我改进
   - 基因组：system 附加指令、工具使用提示、温度、记忆检索条数
   - 评估集：固定汽车任务 + 确定性打分（工具命中 / 事实命中 / 数值精度）
   - 进化：跑基线 → 让 qwen3.5 分析失败用例并提案变异 → 复评 → 仍更优才采纳
   - 全过程落盘，可回滚
   ========================================================= */

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { AI_CONFIG } from './config';
import { chat } from './ollama';
import { runAgent, type AgentResult } from './agent';
import { TOOL_MAP, toolCatalog } from './tools';

const ROOT = path.join(process.cwd(), AI_CONFIG.dataDir, 'rsi');
const STATE_FILE = path.join(ROOT, 'state.json');

export interface Genome {
  version: number;
  label: string;
  parent?: number;
  createdAt: string;
  rationale: string;
  /** 追加在基础 system prompt 之后，可被进化改写 */
  systemExtra: string;
  /** 每个工具的「何时该用」强化提示 */
  toolHints: Record<string, string>;
  temperature: number;
  topK: number;
}

export interface EvalCase {
  id: string;
  question: string;
  expectTools: string[];
  mustInclude: string[];
  /** 确定性数值校验：返回 0-1 */
  check?: (answer: string) => number;
  weight: number;
  tag: string;
}

export interface CaseScore {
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
  /** ok = 正常跑完；timeout / error = 结果不可信，不能用来判断进化是否成功 */
  status?: 'ok' | 'timeout' | 'error';
  /** 同一用例的多次采样分数（RSI_SAMPLES > 1 时才有） */
  sampleScores?: number[];
  note?: string;
}

export interface EvalReport {
  score: number;
  cases: CaseScore[];
  ms: number;
  version: number;
}

export interface EvolutionRun {
  id: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'baseline' | 'proposing' | 'evaluating' | 'done' | 'failed';
  progress: string;
  /** 当前阶段已经跑完的用例（用于页面实时显示进度，不参与决策） */
  partial?: CaseScore[];
  partialPhase?: 'baseline' | 'candidate';
  baseline?: EvalReport;
  candidate?: EvalReport;
  proposed?: { rationale: string; diff: string[] };
  accepted?: boolean;
  reason?: string;
  error?: string;
}

interface RsiState {
  current: Genome;
  history: Genome[];
  runs: EvolutionRun[];
}

/* ---------------- 默认基因组 ---------------- */

function baseGenome(): Genome {
  return {
    version: 1,
    label: 'baseline',
    createdAt: new Date().toISOString(),
    rationale: '初始基因组：只用基础 system prompt 与工具原始描述。',
    systemExtra:
      '回答时先把站内数据取到再下结论；比较类问题用表格化短句；给出价格时必须同时说明是指导价还是成交价。',
    toolHints: {},
    temperature: 0.3,
    topK: 4
  };
}

/* ---------------- 评估集 ---------------- */

const num = (s: string) => {
  const m = s.replace(/[,，]/g, '').match(/\d+(?:\.\d+)?/g);
  return m ? m.map(Number) : [];
};

const near = (answer: string, target: number, tol: number) => {
  const nums = num(answer);
  if (!nums.length) return 0;
  const best = nums.reduce((acc, x) => (Math.abs(x - target) < Math.abs(acc - target) ? x : acc), nums[0]);
  const d = Math.abs(best - target);
  if (d <= tol * 0.35) return 1;
  if (d <= tol) return 0.7;
  return 0;
};

export const EVAL_CASES: EvalCase[] = [
  {
    id: 'loan',
    tag: '车贷数值',
    question: '车价 23 万，首付 30%，贷款 3 年，年利率 4.5%，等额本息月供多少？',
    expectTools: ['loan_calc'],
    mustInclude: ['元'],
    check: (a) => near(a, 4789, 200),
    weight: 1.2
  },
  {
    id: 'value',
    tag: '二手车估值',
    question: '2022 年上牌的 Model Y，跑了 4.5 万公里，车况精品，现在大概值多少钱？',
    expectTools: ['estimate_value'],
    mustInclude: ['万'],
    check: (a) => (num(a).some((x) => x > 8 && x < 30) ? 1 : 0),
    weight: 1.1
  },
  {
    id: 'model',
    tag: '车型检索',
    question: '比亚迪汉 DM-i 的指导价区间和零百加速是多少？',
    expectTools: ['search_models', 'model_detail'],
    mustInclude: ['万'],
    check: (a) => (/汉|DM-i/i.test(a) ? 1 : 0),
    weight: 1
  },
  {
    id: 'sandbox',
    tag: '沙箱复利',
    question: '帮我算一下 30 万本金、年化 3.2%、按年复利存 5 年，到期本息合计多少？',
    expectTools: ['run_in_sandbox'],
    mustInclude: ['万'],
    check: (a) => near(a, 35.1, 0.6),
    weight: 1
  },
  {
    id: 'archive',
    tag: '技术档案',
    question: '站里有关于勒芒或转子发动机的技术档案吗？',
    expectTools: ['search_research', 'search_topics'],
    mustInclude: [],
    check: (a) => (/档案|话题|研究|转子|勒芒/.test(a) ? 1 : 0),
    weight: 0.9
  }
];

/* ---------------- 打分 ---------------- */

export function scoreCase(c: EvalCase, r: AgentResult): CaseScore {
  const used = Array.from(new Set(r.toolCalls.map((t) => t.name)));
  const toolHit = c.expectTools.length ? c.expectTools.filter((t) => used.includes(t)).length / c.expectTools.length : 1;
  const factHit = c.mustInclude.length ? c.mustInclude.filter((k) => r.answer.includes(k)).length / c.mustInclude.length : 1;
  const numeric = c.check ? c.check(r.answer) : factHit;
  const failedTool = r.toolCalls.some((t) => !t.ok) ? 0.25 : 0;
  const tooShort = r.answer.length < 10 ? 0.3 : 0;
  const score = Math.max(0, Math.min(1, 0.45 * toolHit + 0.3 * factHit + 0.25 * numeric - failedTool - tooShort));

  return {
    id: c.id,
    question: c.question,
    tag: c.tag,
    score: Number(score.toFixed(3)),
    toolHit,
    factHit,
    numeric,
    usedTools: used,
    answer: r.answer.slice(0, 300),
    ms: r.ms,
    status: 'ok',
    note: failedTool ? '有工具调用失败' : tooShort ? '回答过短' : undefined
  };
}

/** 单例评估的硬上限：本地 9.7B 模型串行时单例约 60–150s，留足余量但不能无限等 */
const CASE_TIMEOUT_MS = Number(process.env.RSI_CASE_TIMEOUT_MS || 300_000);
/** 评估并发：本地只有一个 GPU，并行不会更快，只会互相拖到超时，所以默认串行 */
const EVAL_CONCURRENCY = Math.max(1, Number(process.env.RSI_EVAL_CONCURRENCY || 1));
/**
 * 每个用例采样次数。本地模型同一问题两次回答的分数能差 0.05，
 * 比采纳阈值 0.008 大一个量级；取中位数能把这条路噪声压下去（代价是时间线性增长）。
 */
const EVAL_SAMPLES = Math.max(1, Math.min(5, Number(process.env.RSI_SAMPLES || 1)));

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} 超过 ${Math.round(ms / 1000)}s 未返回`)), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      }
    );
  });
}

export interface EvalProgress {
  done: number;
  total: number;
  last?: CaseScore;
}

/** 并行跑完评估集（本地 Ollama 会排队，这里用并发 2 控制显存与速度） */
export async function evaluate(
  genome: Genome,
  cases: EvalCase[] = EVAL_CASES,
  onProgress?: (p: EvalProgress) => void
): Promise<EvalReport> {
  const t0 = Date.now();
  const out: CaseScore[] = [];
  const queue = [...cases];
  let done = 0;

  const worker = async () => {
    while (queue.length) {
      const c = queue.shift()!;
      const samples: CaseScore[] = [];
      let failed: CaseScore | null = null;

      for (let k = 0; k < EVAL_SAMPLES; k++) {
        try {
          const r = await withTimeout(
            runAgent([], c.question, { genome, stream: false, noMemory: true, maxSteps: 3 }),
            CASE_TIMEOUT_MS,
            `${c.tag} 用例`
          );
          samples.push(scoreCase(c, r));
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          failed = {
            id: c.id,
            question: c.question,
            tag: c.tag,
            score: 0,
            toolHit: 0,
            factHit: 0,
            numeric: 0,
            usedTools: [],
            answer: '',
            ms: 0,
            status: /超过 \d+s 未返回/.test(msg) ? 'timeout' : 'error',
            note: `运行失败：${msg}`
          };
          break;
        }
      }

      let cs: CaseScore;
      if (failed) {
        cs = failed;
      } else {
        /* 取中位数那次作为代表：分数用中位数，回答/工具用最接近中位数的那次 */
        const sorted = samples.map((x) => x.score).sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        cs = samples.find((x) => x.score === median) || samples[0];
        if (samples.length > 1) cs = { ...cs, sampleScores: sorted, ms: samples.reduce((sum, x) => sum + x.ms, 0) };
      }
      out.push(cs);
      done += 1;
      onProgress?.({ done, total: cases.length, last: cs });
    }
  };

  await Promise.all(Array.from({ length: Math.min(EVAL_CONCURRENCY, cases.length) }, () => worker()));
  const order = cases.map((c) => out.find((o) => o.id === c.id)!).filter(Boolean);
  const totalW = cases.reduce((s, c) => s + c.weight, 0);
  const score = order.reduce((s, o) => s + o.score * (cases.find((c) => c.id === o.id)?.weight || 1), 0) / totalW;
  return { score: Number(score.toFixed(4)), cases: order, ms: Date.now() - t0, version: genome.version };
}

/* ---------------- 变异提案 ---------------- */

interface Proposal {
  rationale: string;
  systemExtra?: string;
  toolHints?: Record<string, string>;
  temperature?: number;
  topK?: number;
}

const TOOL_NAMES = toolCatalog().map((t) => t.name);

function clampGenome(g: Genome, p: Proposal): { genome: Genome; diff: string[] } {
  const next: Genome = {
    ...g,
    version: g.version + 1,
    parent: g.version,
    label: `v${g.version + 1}`,
    createdAt: new Date().toISOString(),
    rationale: (p.rationale || '无说明').slice(0, 300),
    systemExtra: typeof p.systemExtra === 'string' ? p.systemExtra.slice(0, 600) : g.systemExtra,
    toolHints: { ...g.toolHints },
    temperature: typeof p.temperature === 'number' ? Math.min(0.8, Math.max(0, p.temperature)) : g.temperature,
    topK: typeof p.topK === 'number' ? Math.min(8, Math.max(2, Math.round(p.topK))) : g.topK
  };

  if (p.toolHints && typeof p.toolHints === 'object') {
    for (const [k, v] of Object.entries(p.toolHints)) {
      if (TOOL_NAMES.includes(k) && typeof v === 'string' && v.trim()) next.toolHints[k] = v.trim().slice(0, 140);
    }
  }

  const diff: string[] = [];
  if (next.systemExtra !== g.systemExtra) diff.push(`systemExtra: ${next.systemExtra.length} 字（原 ${g.systemExtra.length} 字）`);
  for (const k of Object.keys(next.toolHints)) {
    if (next.toolHints[k] !== g.toolHints[k]) diff.push(`toolHints.${k}: ${next.toolHints[k]}`);
  }
  if (next.temperature !== g.temperature) diff.push(`temperature: ${g.temperature} → ${next.temperature}`);
  if (next.topK !== g.topK) diff.push(`topK: ${g.topK} → ${next.topK}`);
  if (!diff.length) diff.push('无实质变化');
  return { genome: next, diff };
}

async function proposeMutation(genome: Genome, baseline: EvalReport): Promise<{ genome: Genome; diff: string[]; rationale: string }> {
  const failed = baseline.cases
    .slice()
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((c) => `- [${c.tag}] 问题：${c.question}\n  得分 ${c.score}（工具命中 ${c.toolHit}，事实命中 ${c.factHit}，数值 ${c.numeric}）\n  调用工具：${c.usedTools.join(', ') || '无'}\n  实际回答：${c.answer.slice(0, 160)}`)
    .join('\n');

  const prompt = `你在改进一个汽车 AI 助手的系统提示词（自我进化）。当前版本 v${genome.version}，总体得分 ${baseline.score}。
当前 systemExtra：
"""
${genome.systemExtra}
"""
当前工具提示：
${Object.entries(genome.toolHints).map(([k, v]) => `- ${k}: ${v}`).join('\n') || '（无）'}
temperature=${genome.temperature}, topK=${genome.topK}

得分最低的用例：
${failed}

请只输出 JSON，字段：
{"rationale":"一句话说明为什么这样改","systemExtra":"改写后的完整 systemExtra，不超过 300 字，必须包含原有有效要点","toolHints":{"工具名":"该工具一句话使用时机，不超过 60 字"},"temperature":0.0-0.8,"topK":2-8}
可用工具名：${TOOL_NAMES.join(', ')}。
要求：改动要小而具体，针对失败原因；不要写"请更准确"这类空话；不要编造站内不存在的数据源。`;

  const r = await chat([{ role: 'user', content: prompt }], {
    json: true,
    think: false, // 只要结构化 JSON，思考会把它拖到超时
    temperature: 0.6,
    timeoutMs: 180_000
  });
  let p: Proposal;
  try {
    p = JSON.parse(r.content) as Proposal;
  } catch {
    const m = r.content.match(/\{[\s\S]*\}/);
    p = m ? (JSON.parse(m[0]) as Proposal) : { rationale: '模型未返回合法 JSON' };
  }
  const { genome: next, diff } = clampGenome(genome, p);
  return { genome: next, diff, rationale: p.rationale || '无说明' };
}

/* ---------------- 状态持久化 ---------------- */

async function ensureDir() {
  await fs.mkdir(ROOT, { recursive: true });
}

export async function loadState(): Promise<RsiState> {
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    const s = JSON.parse(raw) as RsiState;
    if (!s.current) throw new Error('bad state');
    return { current: s.current, history: s.history || [], runs: s.runs || [] };
  } catch {
    const fresh: RsiState = { current: baseGenome(), history: [], runs: [] };
    await saveState(fresh);
    return fresh;
  }
}

export async function saveState(s: RsiState): Promise<void> {
  await ensureDir();
  const trimmed: RsiState = { current: s.current, history: s.history.slice(-20), runs: s.runs.slice(-20) };
  await fs.writeFile(STATE_FILE, JSON.stringify(trimmed, null, 2), 'utf8');
}

/* ---------------- 单轮运行增量落盘 ---------------- */
/* 每轮进化单独一个文件，状态一变就写；即使进程重启也不会丢进度 */

const RUNS_DIR = path.join(ROOT, 'runs');
const TERMINAL = new Set(['done', 'failed']);

export async function saveRun(run: EvolutionRun): Promise<void> {
  try {
    await fs.mkdir(RUNS_DIR, { recursive: true });
    await fs.writeFile(path.join(RUNS_DIR, `${run.id}.json`), JSON.stringify(run, null, 2), 'utf8');
  } catch {
    /* 落盘失败不阻断进化本身 */
  }
}

async function readRunFiles(): Promise<EvolutionRun[]> {
  try {
    const names = await fs.readdir(RUNS_DIR);
    const out: EvolutionRun[] = [];
    for (const n of names) {
      if (!n.endsWith('.json')) continue;
      try {
        out.push(JSON.parse(await fs.readFile(path.join(RUNS_DIR, n), 'utf8')) as EvolutionRun);
      } catch {
        /* 损坏文件跳过 */
      }
    }
    return out.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  } catch {
    return [];
  }
}

/* ---------------- 进化主流程 ---------------- */

const liveRuns = new Map<string, EvolutionRun>();

export function getLiveRun(id: string): EvolutionRun | undefined {
  return liveRuns.get(id);
}

export function listLiveRuns(): EvolutionRun[] {
  return Array.from(liveRuns.values());
}

/**
 * 合并「内存中正在跑的」与「磁盘上的历史」。
 * 磁盘上处于非终态、但本进程内存里没有的 run = 上次进程重启留下的孤儿，标记为 failed。
 */
export async function listRuns(limit = 12): Promise<EvolutionRun[]> {
  const fromDisk = await readRunFiles();
  const orphans: EvolutionRun[] = [];
  for (const r of fromDisk) {
    if (TERMINAL.has(r.status) || liveRuns.has(r.id)) continue;
    r.status = 'failed';
    r.error = '进程重启中断（进度已落盘，可重新发起一轮）';
    r.progress = '中断';
    r.finishedAt = r.finishedAt || new Date().toISOString();
    orphans.push(r);
    await saveRun(r);
  }
  const merged = new Map<string, EvolutionRun>();
  for (const r of fromDisk) merged.set(r.id, r);
  for (const r of liveRuns.values()) merged.set(r.id, { ...merged.get(r.id), ...r });
  return Array.from(merged.values())
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, limit);
}

/** 找出一轮仍在进行中的（本进程内）进化 */
export function runningEvolution(): EvolutionRun | undefined {
  return listLiveRuns().find((r) => !TERMINAL.has(r.status));
}

/** 状态变更 + 立刻落盘 */
async function bump(run: EvolutionRun, patch: Partial<EvolutionRun>): Promise<void> {
  Object.assign(run, patch);
  await saveRun(run);
}

/** 启动一轮进化（后台执行，立即返回 run；每步都落盘） */
export async function startEvolution(): Promise<EvolutionRun> {
  const state = await loadState();
  const run: EvolutionRun = {
    id: `run_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
    startedAt: new Date().toISOString(),
    status: 'running',
    progress: '准备基线评估'
  };
  liveRuns.set(run.id, run);
  await saveRun(run);

  void (async () => {
    const t0 = Date.now();
    try {
      /* 1. 基线 */
      await bump(run, {
        status: 'baseline',
        progress: `基线评估 v${state.current.version}：0/${EVAL_CASES.length}`,
        partial: [],
        partialPhase: 'baseline'
      });
      const baseline = await evaluate(state.current, EVAL_CASES, (p) => {
        if (p.last) run.partial = [...(run.partial || []), p.last];
        run.progress = `基线评估 v${state.current.version}：${p.done}/${p.total}${p.last ? ` · 刚完成 ${p.last.tag} ${p.last.score}` : ''}`;
        void saveRun(run);
      });
      await bump(run, { baseline, progress: `基线得分 ${baseline.score}（${(baseline.ms / 1000).toFixed(0)}s）` });

      /* 2. 提案 */
      await bump(run, { status: 'proposing', progress: '让 qwen3.5 分析失败用例并给出变异' });
      const { genome: candidate, diff, rationale } = await proposeMutation(state.current, baseline);
      await bump(run, { proposed: { rationale, diff } });

      /* 提案没改动任何字段就别浪费一轮复评（本地模型跑一次约 6 分钟） */
      if (diff.length === 1 && diff[0] === '无实质变化') {
        await bump(run, {
          accepted: false,
          reason: '提案没有产生实质变化（模型返回内容与当前基因组等价），本轮跳过复评，保留原版本',
          status: 'done',
          progress: `完成（${((Date.now() - t0) / 1000).toFixed(0)}s，跳过复评）`,
          finishedAt: new Date().toISOString()
        });
        return;
      }

      /* 3. 复评 */
      await bump(run, {
        status: 'evaluating',
        progress: `候选评估 v${candidate.version}：0/${EVAL_CASES.length}`,
        partial: [],
        partialPhase: 'candidate'
      });
      const candReport = await evaluate(candidate, EVAL_CASES, (p) => {
        if (p.last) run.partial = [...(run.partial || []), p.last];
        run.progress = `候选评估 v${candidate.version}：${p.done}/${p.total}${p.last ? ` · 刚完成 ${p.last.tag} ${p.last.score}` : ''}`;
        void saveRun(run);
      });
      await bump(run, { candidate: candReport });

      /* 4. 决策：精英保留（评估不可信时一律不采纳，避免在噪声上进化） */
      const invalid = [...baseline.cases, ...candReport.cases].filter((c) => c.status && c.status !== 'ok');
      const delta = candReport.score - baseline.score;
      const accept = invalid.length === 0 && delta > 0.008;
      const reason =
        invalid.length > 0
          ? `评估不可信：${invalid.map((c) => `${c.tag}(${c.status})`).join('、')}；本轮不采纳，保留 v${state.current.version}，可重跑一次`
          : accept
            ? `得分 ${baseline.score} → ${candReport.score}（+${delta.toFixed(3)}），采纳 v${candidate.version}`
            : `得分 ${baseline.score} → ${candReport.score}（${delta.toFixed(3)}），未达采纳阈值 0.008，保留 v${state.current.version}`;

      const fresh = await loadState();
      if (accept) {
        fresh.history.push(state.current);
        fresh.current = candidate;
      }
      await saveState(fresh);

      await bump(run, {
        accepted: accept,
        reason,
        status: 'done',
        progress: `完成（${((Date.now() - t0) / 1000).toFixed(0)}s）`,
        finishedAt: new Date().toISOString()
      });
    } catch (e) {
      await bump(run, {
        status: 'failed',
        error: e instanceof Error ? e.message : String(e),
        progress: '失败',
        finishedAt: new Date().toISOString()
      });
    }
  })();

  return run;
}

/** 回滚到历史版本 */
export async function rollbackTo(version: number): Promise<{ ok: boolean; current?: Genome; message: string }> {
  const state = await loadState();
  const target = state.history.find((g) => g.version === version);
  if (!target) return { ok: false, message: `历史里没有 v${version}` };
  const newCurrent: Genome = {
    ...target,
    version: state.current.version + 1,
    parent: target.version,
    label: `v${state.current.version + 1}（回滚 ${target.label}）`,
    createdAt: new Date().toISOString(),
    rationale: `回滚到 v${version}：${target.rationale}`
  };
  state.history.push(state.current);
  state.current = newCurrent;
  await saveState(state);
  return { ok: true, current: newCurrent, message: `已回滚，当前生效 v${newCurrent.version}（内容同 v${version}）` };
}

/** 手工编辑基因组（人也可以直接改） */
export async function patchGenome(patch: Partial<Pick<Genome, 'systemExtra' | 'toolHints' | 'temperature' | 'topK' | 'rationale'>>): Promise<Genome> {
  const state = await loadState();
  const { genome } = clampGenome(state.current, {
    rationale: patch.rationale || '人工编辑',
    systemExtra: patch.systemExtra,
    toolHints: patch.toolHints,
    temperature: patch.temperature,
    topK: patch.topK
  });
  state.history.push(state.current);
  state.current = genome;
  await saveState(state);
  return genome;
}

export { TOOL_MAP };
