/* =========================================================
   Agent 运行器：记忆检索 → 工具循环 → 回答
   - chat API 与 RSI 评估共用同一套编排
   - 事件流式输出，前端可实时展示思考 / 工具 / 沙箱
   ========================================================= */

import { AI_CONFIG } from './config';
import { chat, chatStream, type ChatMessage, type ChatStats, type ToolCall } from './ollama';
import { TOOL_MAP, executeTool, toolSchemas, type ToolResult } from './tools';
import { formatHits, searchFacts, type Hit } from './memory';
import { classics, models, supercars } from '@/lib/data';
import type { Genome } from './rsi';

export const BASE_SYSTEM = `你是「汽车仓库 · MOTOR DEPOT」的 AI 汽车助手，运行在本地 qwen3.5 上，服务全球跑车与古董车技术发烧友。

工作准则：
1. 站内数据（车型、价格、参数、二手车、藏品、社区话题、技术档案）必须通过工具获取，禁止凭记忆编造数字。价格单位是万元。
   只要问题涉及具体车型、价格、车源、藏品或话题，第一轮就必须先调用检索类工具；没有工具结果时不得给出具体车名、价格或编号。
   recall_facts 只补充用户背景，不能替代检索：涉及车源/车型/价格时必须另外调用 search_* / estimate_value / retention_rank。
   回答里每出现一个具体车名或金额，都必须来自本轮某次工具结果，否则属于严重错误。
2. 站内是示例数据集（30 款在售车型、14 台古董车、14 台超跑、18 台二手车源）。推荐二手车时只能引用 search_used 返回的条目，不得引入列表之外的车型；列表没有合适的就直说没有。
3. 先给结论，再给依据。关键数字后面用括号标注来源工具名，例如（search_models）。
4. 涉及复利、折旧序列、多次试算、单位换算等精确计算时，调用 run_in_sandbox 写代码算，不要心算。
5. 用户透露了预算、城市、正在开的车、关注点等信息时，要结合「长期记忆」作答；不确定就说明假设。
6. 回答用简体中文，默认 200 字以内，条列优先；用户要求详细时才展开。
7. 工具返回空结果时，如实说明并给出放宽条件的建议，不要编造车源。`;

export interface AgentEvent {
  type: 'memory' | 'thinking' | 'content' | 'tool_start' | 'tool_result' | 'guard_retry' | 'memory_write' | 'done' | 'error' | 'close';
  text?: string;
  hits?: { id: string; text: string; score: number; sim?: number; kw?: number }[];
  tool?: {
    name: string;
    title: string;
    args: Record<string, unknown>;
    ok?: boolean;
    text?: string;
    ms?: number;
    cached?: boolean;
    data?: unknown;
  };
  stats?: ChatStats;
  answer?: string;
  steps?: number;
  refs?: { label: string; href: string; kind: string }[];
}

const RETRIEVAL_TOOLS = new Set([
  'search_models',
  'model_detail',
  'compare_models',
  'list_legends',
  'legend_detail',
  'search_used',
  'estimate_value',
  'retention_rank',
  'search_topics',
  'search_research'
]);

/** 回答里出现了具体金额/站点车型名，但本轮没有检索类工具调用 → 判定为幻觉风险 */
/** 计算类工具：它们的输出本身就是"数据来源"，回答里的金额/数值可以直接来自它们 */
const COMPUTE_TOOLS = new Set(['loan_calc', 'vin_decode', 'run_in_sandbox']);

/** 用来识别"回答里写了假的工具出处" */
const TOOL_NAMES = Array.from(TOOL_MAP.keys());

function looksFabricated(answer: string, calls: AgentResult['toolCalls']): boolean {
  /* 只有"拿到过非空检索结果"才算有效检索；调用过但查空仍需解释清楚 */
  if (calls.some((c) => RETRIEVAL_TOOLS.has(c.name) && c.ok && !c.empty)) return false;
  if (answer.length < 8) return false;
  /* 一个工具都没调，却在回答里写着「（search_research）」这种出处 → 引用是假的 */
  if (!calls.length && TOOL_NAMES.some((n) => answer.includes(n))) return true;
  /* 算过的数字不算编造：车贷 / VIN / 沙箱是确定性计算，结果就是出处 */
  const computed = calls.some((c) => COMPUTE_TOOLS.has(c.name) && c.ok);
  if (!computed && /\d+(\.\d+)?\s*万/.test(answer)) return true;
  const names = [...models.map((m) => m.name), ...classics.map((c) => c.name), ...supercars.map((s) => s.name)];
  return names.some((n) => n && n.length >= 2 && answer.includes(n));
}

async function guardRetry(
  messages: ChatMessage[],
  answer: string,
  calls: AgentResult['toolCalls']
): Promise<{ answer: string; calls: AgentResult['toolCalls']; stats?: ChatStats } | null> {
  if (!looksFabricated(answer, calls)) return null;
  const nudged: ChatMessage[] = [
    ...messages,
    { role: 'assistant', content: answer },
    {
      role: 'user',
      content:
        '你上一条回答没有调用任何检索工具却给出了具体车名或金额，这是不允许的。请现在调用必要的检索工具（search_models / search_used / estimate_value 等），基于工具返回的真实条目重新回答；如果站内确实没有匹配项，就直说没有。'
    }
  ];
  const newCalls: AgentResult['toolCalls'] = [];
  let stats: ChatStats | undefined;
  let finalAnswer = answer;

  for (let i = 0; i < 2; i++) {
    const r = await chat(nudged, { tools: toolSchemas(), temperature: 0.1, think: false });
    stats = r.stats;
    if (!r.toolCalls.length) {
      finalAnswer = (r.content || '').trim() || answer;
      return newCalls.length ? { answer: finalAnswer, calls: newCalls, stats } : null;
    }
    nudged.push({ role: 'assistant', content: r.content, tool_calls: r.toolCalls });
    for (const c of r.toolCalls) {
      const tr = await executeTool(c.name, c.args);
      newCalls.push({ name: c.name, args: c.args, ok: tr.ok, text: tr.text, ms: tr.ms, empty: tr.empty, cached: tr.cached, data: tr.data });
      nudged.push({ role: 'tool', content: tr.text.slice(0, 2400), tool_name: c.name });
    }
  }
  return newCalls.length ? { answer: finalAnswer, calls: newCalls, stats } : null;
}

/* 常见品牌词表：用于识别回答里"站内根本没有"的车型 */
const BRAND_WORDS = [
  '宝马', '奥迪', '奔驰', '保时捷', '法拉利', '兰博基尼', '兰博', '迈凯伦', '布加迪', '阿斯顿·马丁', '阿斯顿马丁',
  '玛莎拉蒂', '捷豹', '路虎', '沃尔沃', '凯迪拉克', '林肯', '雷克萨斯', '英菲尼迪', '讴歌', '特斯拉', '比亚迪',
  '蔚来', '小鹏', '理想', '问界', '极氪', '领克', '坦克', '哈弗', '吉利', '长安', '奇瑞', '长城', '五菱', '大众',
  '丰田', '本田', '日产', '马自达', '斯巴鲁', '三菱', '现代', '起亚', '红旗', '名爵', '荣威', '别克', '雪佛兰',
  '福特', 'MINI', 'smart', '劳斯莱斯', '宾利', '科尼赛克', '帕加尼', '阿尔法·罗密欧', '斯柯达', '标致',
  '雪铁龙', '雷诺', '路特斯', '讴歌', '捷尼赛思'
];

/** 回答中的金额是否都能在工具结果里找到（容忍千分位、小数位与四舍五入差异） */
function amountsGrounded(answer: string, corpus: string): boolean {
  const got = (corpus.replace(/[,，]/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const nums = (answer.replace(/[,，]/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
  /* 只校验"金额/数值"：出现在「万/元/期/%/秒」附近的数字 */
  const amountLike = (answer.match(/\d+(?:\.\d+)?\s*(?:万|万元|元|期|%|秒)/g) || []).map((x) =>
    Number((x.match(/\d+(?:\.\d+)?/) || ['0'])[0])
  );
  const checks = amountLike.length ? amountLike : nums;
  /* 35.1 与工具算出的 35.11 视为同一个数：按 1% 相对误差（下限 0.05）比对 */
  const missing = checks.filter((n) => !got.some((g) => Math.abs(g - n) <= Math.max(Math.abs(n) * 0.01, 0.05)));
  return missing.length === 0;
}

/** 最终护栏：回答里出现了站内没有的车名/金额 → 改成基于工具结果的老实回答 */
function sanitizeAnswer(
  answer: string,
  userText: string,
  calls: AgentResult['toolCalls'],
  hitsText: string
): { answer: string; replaced: boolean; reason?: string } {
  /* 用户自己在问题里说过的数字（如"车价 23 万"）不算编造，一并算作合法出处 */
  const corpus = `${calls.map((c) => `${c.text} ${JSON.stringify(c.args)}`).join('\n')}\n${hitsText}\n${userText}`.toLowerCase();
  const user = userText.toLowerCase();

  const hasGroundedRetrieval = calls.some((c) => RETRIEVAL_TOOLS.has(c.name) && c.ok && !c.empty);
  /* 算过的答案，数字都有出处，不再做金额比对 */
  const computed = calls.some((c) => COMPUTE_TOOLS.has(c.name) && c.ok);
  const fabricatedBrands = BRAND_WORDS.filter(
    (b) => answer.includes(b) && !corpus.includes(b.toLowerCase()) && !user.includes(b.toLowerCase())
  );
  const moneyBad = !computed && /万|元/.test(answer) && !amountsGrounded(answer, corpus);

  if (!fabricatedBrands.length && !moneyBad) return { answer, replaced: false };
  if (!calls.length) return { answer, replaced: false };

  const lines: string[] = [];
  const emptyCall = [...calls].reverse().find((c) => c.empty);
  const emptyData = (emptyCall?.data || {}) as { sample?: string[] };
  const brief = userText.length > 36 ? `${userText.slice(0, 36)}…` : userText;

  if (!hasGroundedRetrieval) {
    lines.push(`站内没有查到符合「${brief}」的记录，我不编造车源。`);
    if (emptyData.sample?.length) {
      lines.push('当前库里可参考的条目（示例数据，不是本次筛选结果）：');
      emptyData.sample.forEach((x) => lines.push(`- ${x}`));
    }
    lines.push('要不要我放宽预算或城市再筛一次？也可以改看全站在售车型、藏品或技术档案。');
  } else {
    lines.push('按站内实际检索结果：');
    calls
      .filter((c) => c.ok && !c.empty)
      .slice(-1)
      .forEach((c) => {
        const d = c.data as { items?: { name?: string; title?: string; price?: string }[] } | undefined;
        if (d?.items?.length) {
          d.items.slice(0, 6).forEach((it) => lines.push(`- ${it.name || it.title}${it.price ? `（${it.price}）` : ''}`));
        } else {
          lines.push(c.text.split('\n').slice(0, 5).join('\n'));
        }
      });
    lines.push('（以上来自站内示例数据，未包含清单外的车型）');
  }
  return {
    answer: lines.join('\n'),
    replaced: true,
    reason: fabricatedBrands.length ? `未收录品牌：${fabricatedBrands.join('、')}` : '金额无出处'
  };
}

export interface AgentOptions {
  genome?: Genome;
  sessionId?: string;
  /** 是否流式产出事件（RSI 评估用 false，只要最终结果） */
  stream?: boolean;
  maxSteps?: number;
  signal?: AbortSignal;
  /** 跳过记忆检索（评估时避免污染） */
  noMemory?: boolean;
  onEvent?: (e: AgentEvent) => void;
}

export interface SourceRef {
  label: string;
  href: string;
  kind: string;
}

export interface AgentResult {
  answer: string;
  thinking: string;
  toolCalls: { name: string; args: Record<string, unknown>; ok: boolean; text: string; ms?: number; empty?: boolean; cached?: boolean; data?: unknown }[];
  /** 回答里用到的站内条目（可点跳转），供界面渲染"来源" */
  refs: SourceRef[];
  hits: Hit[];
  steps: number;
  stats: ChatStats;
  ms: number;
}

/** 从工具返回的 data 里提取可跳转的站内条目 */
function refsFromCalls(calls: AgentResult['toolCalls']): SourceRef[] {
  const out: SourceRef[] = [];
  const push = (label: unknown, href: string, kind: string) => {
    const text = String(label || '').trim();
    if (!text || out.some((o) => o.href === href)) return;
    out.push({ label: text.slice(0, 40), href, kind });
  };

  for (const c of calls) {
    if (!c.ok || c.empty) continue;
    const d = c.data as Record<string, unknown> | undefined;
    if (!d || typeof d !== 'object') continue;
    const items = Array.isArray(d.items) ? (d.items as Record<string, unknown>[]) : [];
    switch (d.kind) {
      case 'models':
        items.forEach((m) => push(m.name, `/cars/${m.id}`, '车型'));
        break;
      case 'model':
        push(d.name, `/cars/${d.id}`, '车型');
        break;
      case 'classics':
        items.forEach((x) => push(x.name, `/legends/classic/${x.id}`, '古董车'));
        break;
      case 'supers':
        items.forEach((x) => push(x.name, `/legends/supercar/${x.id}`, '超跑'));
        break;
      case 'legend': {
        const id = String(d.id || '');
        push(d.name, `/legends/${id.startsWith('c') ? 'classic' : 'supercar'}/${id}`, '典藏');
        break;
      }
      case 'used':
        items.forEach((x) => push(x.title, `/used/${x.id}`, '二手车'));
        break;
      case 'topics':
        items.forEach((x) => push(x.title, `/community/${x.id}`, '话题'));
        break;
      case 'research':
        items.forEach((x) => push(x.title, '/research', '档案'));
        break;
      default:
        break;
    }
  }
  return out.slice(0, 8);
}

/** 组装本次对话的 system prompt */
export function buildSystemPrompt(genome?: Genome, hits: Hit[] = []): string {
  const parts = [BASE_SYSTEM];
  if (genome?.systemExtra?.trim()) parts.push(`【自我改进附加指令 v${genome.version}】\n${genome.systemExtra.trim()}`);
  if (hits.length) parts.push(`【长期记忆（用户此前透露的信息，可直接使用）】\n${formatHits(hits)}`);
  return parts.join('\n\n');
}

/** 完整跑一轮 agent：记忆 → 工具循环 → 回答 */
export async function runAgent(history: ChatMessage[], userText: string, opts: AgentOptions = {}): Promise<AgentResult> {
  const t0 = Date.now();
  const emit = (e: AgentEvent) => opts.onEvent?.(e);
  const genome = opts.genome;

  /* 1. 记忆检索 */
  let hits: Hit[] = [];
  if (!opts.noMemory) {
    try {
      hits = await searchFacts(userText, { topK: genome?.topK ?? AI_CONFIG.memoryTopK });
    } catch {
      hits = [];
    }
  }
  if (hits.length) {
    emit({
      type: 'memory',
      hits: hits.map((h) => ({ id: h.fact.id, text: h.fact.text, score: h.score, sim: h.sim, kw: h.kw }))
    });
  }

  const messages: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(genome, hits) },
    ...history.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-8),
    { role: 'user', content: userText }
  ];

  const maxSteps = Math.min(Math.max(opts.maxSteps ?? AI_CONFIG.maxToolSteps, 1), 8);
  const schemas = toolSchemas(genome?.toolHints || {});
  const temperature = genome?.temperature ?? 0.3;

  const allCalls: AgentResult['toolCalls'] = [];
  let answer = '';
  let thinking = '';
  let stats: ChatStats = { model: AI_CONFIG.chatModel, ms: 0 };
  let steps = 0;

  /* 2. 工具循环 */
  for (let step = 0; step < maxSteps; step++) {
    steps = step + 1;
    const wantStream = opts.stream !== false;

    if (wantStream) {
      let turnText = '';
      let turnThinking = '';
      let calls: ToolCall[] = [];
      for await (const ev of chatStream(messages, { tools: schemas, temperature, signal: opts.signal, think: AI_CONFIG.think })) {
        if (ev.type === 'thinking') {
          turnThinking += ev.text;
          emit({ type: 'thinking', text: ev.text });
        } else if (ev.type === 'content') {
          turnText += ev.text;
          emit({ type: 'content', text: ev.text });
        } else if (ev.type === 'tool_calls') {
          calls = ev.calls;
        } else if (ev.type === 'done') {
          stats = ev.stats;
        }
      }
      thinking += turnThinking;
      answer = turnText.trim() || answer;

      if (!calls.length) break;
      messages.push({ role: 'assistant', content: turnText, tool_calls: calls });

      for (const c of calls) {
        emit({ type: 'tool_start', tool: { name: c.name, title: TOOL_MAP.get(c.name)?.title || c.name, args: c.args } });
        const r: ToolResult & { name: string; title: string } = await executeTool(c.name, c.args);
        allCalls.push({ name: c.name, args: c.args, ok: r.ok, text: r.text, ms: r.ms, empty: r.empty, data: r.data });
        emit({ type: 'tool_result', tool: { name: c.name, title: r.title, args: c.args, ok: r.ok, text: r.text, ms: r.ms, data: r.data } });
        messages.push({ role: 'tool', content: r.text.slice(0, 2400), tool_name: c.name });
      }
    } else {
      const r = await chat(messages, { tools: schemas, temperature, signal: opts.signal, think: false });
      stats = r.stats;
      thinking += r.thinking;
      if (!r.toolCalls.length) {
        answer = r.content;
        break;
      }
      answer = r.content || answer;
      messages.push({ role: 'assistant', content: r.content, tool_calls: r.toolCalls });
      for (const c of r.toolCalls) {
        const tr = await executeTool(c.name, c.args);
        allCalls.push({ name: c.name, args: c.args, ok: tr.ok, text: tr.text, ms: tr.ms, empty: tr.empty, cached: tr.cached, data: tr.data });
        emit({ type: 'tool_result', tool: { name: c.name, title: tr.title, args: c.args, ok: tr.ok, text: tr.text, ms: tr.ms, cached: tr.cached, data: tr.data } });
        messages.push({ role: 'tool', content: tr.text.slice(0, 2400), tool_name: c.name });
      }
    }
  }

  /* 3. 兜底：工具轮次用尽仍没答案，补一次无工具收尾 */
  if (!answer) {
    const final = await chat(
      [...messages, { role: 'user', content: '请基于上面的工具结果直接给出最终回答，不要再调用工具。' }],
      { temperature, signal: opts.signal, think: false }
    );
    answer = final.content;
    stats = final.stats;
    emit({ type: 'content', text: answer });
  }

  /* 4. 幻觉守卫：出现具体车名/金额却没有检索类工具 → 强制重试一次 */
  const done = await guardRetry(messages, answer, allCalls);
  if (done) {
    answer = done.answer;
    if (done.stats) stats = done.stats;
    steps += 1;
    emit({ type: 'guard_retry', text: '检测到回答未引用站内检索结果，已强制重新检索' });
    for (const c of done.calls) {
      allCalls.push(c);
      emit({ type: 'tool_result', tool: { name: c.name, title: TOOL_MAP.get(c.name)?.title || c.name, args: c.args, ok: c.ok, text: c.text, ms: c.ms } });
    }
  }

  /* 5. 最终护栏：剔除无出处的车名与金额 */
  const hitsText = formatHits(hits);
  const fixed = sanitizeAnswer(answer, userText, allCalls, hitsText);
  if (fixed.replaced && fixed.answer.trim()) {
    answer = fixed.answer;
    emit({ type: 'guard_retry', text: `已修正无出处的表述（${fixed.reason}）` });
    emit({ type: 'content', text: '' });
  }

  const result: AgentResult = {
    answer: answer.trim(),
    thinking: thinking.trim(),
    toolCalls: allCalls,
    refs: refsFromCalls(allCalls),
    hits,
    steps,
    stats,
    ms: Date.now() - t0
  };
  emit({ type: 'done', answer: result.answer, stats, steps, refs: result.refs });
  return result;
}
