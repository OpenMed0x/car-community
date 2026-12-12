/* =========================================================
   记忆管理
   - 会话记忆：按 sessionId 落 JSONL，刷新后可回放
   - 长期记忆：事实条目 + bge-m3 向量，余弦 + 关键词混合检索
   - 无向量服务时自动降级为纯关键词检索，不阻断对话
   ========================================================= */

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { AI_CONFIG } from './config';
import { embed } from './ollama';

const ROOT = path.join(process.cwd(), AI_CONFIG.dataDir, 'memory');
const LONG_FILE = path.join(ROOT, 'long.jsonl');
const SESSION_DIR = path.join(ROOT, 'sessions');

export interface LongFact {
  id: string;
  text: string;
  tags: string[];
  source: 'user' | 'auto' | 'seed';
  sessionId?: string;
  ts: string;
  /** base64 编码的 Float32Array */
  vec?: string;
  dim?: number;
}

export interface SessionEntry {
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  ts: string;
  meta?: Record<string, unknown>;
}

export interface Hit {
  fact: LongFact;
  score: number;
  sim?: number;
  kw?: number;
}

/* ---------- 基础 IO ---------- */

let writeChain: Promise<void> = Promise.resolve();

async function ensureDirs() {
  await fs.mkdir(SESSION_DIR, { recursive: true });
}

async function appendLine(file: string, obj: unknown) {
  await ensureDirs();
  const line = JSON.stringify(obj) + '\n';
  writeChain = writeChain.then(() => fs.appendFile(file, line, 'utf8'));
  return writeChain;
}

async function readJsonl<T>(file: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    return raw
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => {
        try {
          return JSON.parse(l) as T;
        } catch {
          return null;
        }
      })
      .filter((x): x is T => x !== null);
  } catch {
    return [];
  }
}

async function rewrite(file: string, rows: unknown[]) {
  await ensureDirs();
  const body = rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '');
  await fs.writeFile(file, body, 'utf8');
}

/* ---------- 向量编解码 ---------- */

function encodeVec(v: number[]): string {
  const f = new Float32Array(v);
  return Buffer.from(f.buffer, f.byteOffset, f.byteLength).toString('base64');
}

function decodeVec(b64: string): Float32Array | null {
  try {
    const buf = Buffer.from(b64, 'base64');
    if (!buf.byteLength || buf.byteLength % 4 !== 0) return null;
    /* Buffer 池的 byteOffset 不一定 4 字节对齐，先拷贝到独立 ArrayBuffer */
    const ab = new ArrayBuffer(buf.byteLength);
    new Uint8Array(ab).set(buf);
    return new Float32Array(ab);
  } catch {
    return null;
  }
}

function cosine(a: Float32Array, b: Float32Array): number {
  const n = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/* ---------- 关键词回退：中文 2-gram + 英文/数字词 ---------- */

function tokens(text: string): Set<string> {
  const out = new Set<string>();
  const clean = text.toLowerCase().replace(/[^\p{Script=Han}a-z0-9]+/gu, ' ');
  for (const w of clean.split(' ')) {
    if (!w) continue;
    if (/^[a-z0-9]+$/.test(w) && w.length > 1) out.add(w);
    else if (/\p{Script=Han}/u.test(w)) {
      for (let i = 0; i < w.length - 1; i++) out.add(w.slice(i, i + 2));
      if (w.length === 1) out.add(w);
    }
  }
  return out;
}

function keywordScore(query: string, text: string): number {
  const q = tokens(query);
  if (!q.size) return 0;
  const t = tokens(text);
  let hit = 0;
  q.forEach((k) => {
    if (t.has(k)) hit += 1;
  });
  return hit / q.size;
}

/* ---------- 长期记忆 ---------- */

export async function listFacts(limit = 50): Promise<LongFact[]> {
  const rows = await readJsonl<LongFact>(LONG_FILE);
  return rows.sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, limit);
}

export async function addFact(
  text: string,
  opts: { tags?: string[]; source?: LongFact['source']; sessionId?: string; vector?: boolean } = {}
): Promise<LongFact> {
  const clean = text.trim().replace(/\s+/g, ' ');
  let vec: string | undefined;
  let dim: number | undefined;
  if (opts.vector !== false) {
    try {
      const [v] = await embed(clean, 15_000);
      if (v?.length) {
        vec = encodeVec(v);
        dim = v.length;
      }
    } catch {
      /* 向量服务不可用 → 纯关键词 */
    }
  }
  const fact: LongFact = {
    id: `f_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    text: clean.slice(0, 600),
    tags: (opts.tags || []).slice(0, 6),
    source: opts.source || 'auto',
    sessionId: opts.sessionId,
    ts: new Date().toISOString(),
    vec,
    dim
  };
  await appendLine(LONG_FILE, fact);
  return fact;
}

export async function deleteFact(id: string): Promise<boolean> {
  const rows = await readJsonl<LongFact>(LONG_FILE);
  const next = rows.filter((r) => r.id !== id);
  if (next.length === rows.length) return false;
  await rewrite(LONG_FILE, next);
  return true;
}

export async function searchFacts(query: string, opts: { topK?: number; sessionId?: string } = {}): Promise<Hit[]> {
  const topK = opts.topK ?? AI_CONFIG.memoryTopK;
  const rows = await readJsonl<LongFact>(LONG_FILE);
  if (!rows.length) return [];

  let qvec: Float32Array | null = null;
  try {
    const [v] = await embed(query, 12_000);
    if (v?.length) qvec = new Float32Array(v);
  } catch {
    qvec = null;
  }

  const hits: Hit[] = rows.map((fact) => {
    const kw = keywordScore(query, `${fact.text} ${fact.tags.join(' ')}`);
    let sim: number | undefined;
    if (qvec && fact.vec) {
      const fv = decodeVec(fact.vec);
      if (fv) sim = Math.max(0, cosine(qvec, fv));
    }
    const score = sim === undefined ? kw : sim * 0.72 + kw * 0.28;
    return { fact, score, sim, kw };
  });

  return hits
    .filter((h) => h.score > 0.18)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/* ---------- 会话记忆 ---------- */

function safeSessionId(id: string): string {
  return (id || 'default').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'default';
}

const sessionFile = (id: string) => path.join(SESSION_DIR, `${safeSessionId(id)}.jsonl`);

export async function appendSession(id: string, entry: SessionEntry): Promise<void> {
  await appendLine(sessionFile(id), entry);
}

export async function getSession(id: string, limit = 200): Promise<SessionEntry[]> {
  const rows = await readJsonl<SessionEntry>(sessionFile(id));
  return rows.slice(-limit);
}

export async function clearSession(id: string): Promise<void> {
  await ensureDirs();
  await fs.rm(sessionFile(id), { force: true });
}

/**
 * 去掉最后一轮问答（末尾的 assistant + 紧邻的 user）。
 * 「重新生成」时先摘掉旧答案，再按正常路径重新写入，避免同一问题在会话里出现两次。
 */
export async function dropLastTurn(id: string): Promise<{ dropped: number }> {
  const file = sessionFile(id);
  const rows = await readJsonl<SessionEntry>(file);
  if (!rows.length) return { dropped: 0 };
  let dropped = 0;
  if (rows[rows.length - 1]?.role === 'assistant') {
    rows.pop();
    dropped += 1;
  }
  if (rows[rows.length - 1]?.role === 'user') {
    rows.pop();
    dropped += 1;
  }
  await ensureDirs();
  const body = rows.map((r) => JSON.stringify(r)).join('\n');
  await fs.writeFile(file, body ? `${body}\n` : '', 'utf8');
  return { dropped };
}

export async function listSessions(): Promise<{ id: string; turns: number; updatedAt: string; preview: string }[]> {
  await ensureDirs();
  const files = await fs.readdir(SESSION_DIR);
  const out = [];
  for (const f of files) {
    if (!f.endsWith('.jsonl')) continue;
    const id = f.replace(/\.jsonl$/, '');
    const rows = await readJsonl<SessionEntry>(path.join(SESSION_DIR, f));
    const firstUser = rows.find((r) => r.role === 'user');
    out.push({
      id,
      turns: rows.filter((r) => r.role === 'user').length,
      updatedAt: rows[rows.length - 1]?.ts || '',
      preview: (firstUser?.content || '').slice(0, 40)
    });
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30);
}

/* ---------- 记忆抽取 ---------- */

const RULE_PATTERNS: { re: RegExp; tag: string }[] = [
  { re: /我(的)?(预算|准备|打算|想买|想换|在看)/, tag: '购买意向' },
  { re: /我(住|在)(北京|上海|广州|深圳|杭州|成都|武汉|重庆)/, tag: '城市' },
  { re: /我(开|开的是|有一台|家里有)/, tag: '现有车辆' },
  { re: /我(关注|喜欢|偏爱|比较在意|最看重)/, tag: '偏好' },
  { re: /我(是|做)(工程师|技师|学生|车主|修复)/, tag: '身份' }
];

/** 规则粗筛：判断这条用户消息是否值得写入长期记忆 */
export function worthRemembering(userText: string): { hit: boolean; tags: string[] } {
  const tags: string[] = [];
  for (const p of RULE_PATTERNS) if (p.re.test(userText)) tags.push(p.tag);
  return { hit: tags.length > 0 && userText.length <= 300, tags: Array.from(new Set(tags)) };
}

/** 把用户原话整理成一句可检索的事实（不调用模型，避免额外延迟） */
export function factFromUserText(userText: string, tags: string[]): string {
  const t = userText.replace(/\s+/g, ' ').trim();
  return tags.length ? `[${tags.join('/')}] ${t}`.slice(0, 300) : t.slice(0, 300);
}

/** 组装给模型的记忆上下文 */
export function formatHits(hits: Hit[]): string {
  if (!hits.length) return '';
  return hits
    .map((h, i) => `${i + 1}. ${h.fact.text}${h.fact.ts ? `（${h.fact.ts.slice(0, 10)}）` : ''}`)
    .join('\n');
}
