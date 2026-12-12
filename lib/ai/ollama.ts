/* =========================================================
   Ollama 客户端：qwen3.5 对话（流式 / 非流式 / 工具调用）
                   + bge-m3 文本嵌入
   ========================================================= */

import { AI_CONFIG } from './config';

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  thinking?: string;
  tool_calls?: ToolCall[];
  tool_name?: string;
}

export interface ToolSchema {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatStats {
  model: string;
  ms: number;
  evalCount?: number;
  promptEvalCount?: number;
}

export interface ChatResult {
  content: string;
  thinking: string;
  toolCalls: ToolCall[];
  stats: ChatStats;
}

interface RawToolCall {
  id?: string;
  function?: { name?: string; arguments?: unknown };
}

interface RawChatMessage {
  content?: string;
  thinking?: string;
  tool_calls?: RawToolCall[];
}

function normalizeToolCalls(raw: RawToolCall[] | undefined): ToolCall[] {
  if (!raw?.length) return [];
  return raw.map((c, i) => {
    let args: Record<string, unknown> = {};
    const a = c.function?.arguments;
    if (typeof a === 'string') {
      try {
        args = JSON.parse(a) as Record<string, unknown>;
      } catch {
        args = { raw: a };
      }
    } else if (a && typeof a === 'object') {
      args = a as Record<string, unknown>;
    }
    return {
      id: c.id || `call_${i}_${Math.random().toString(36).slice(2, 8)}`,
      name: c.function?.name || 'unknown',
      args
    };
  });
}

/** 把内部消息转成 Ollama 需要的线上格式 */
function toWire(m: ChatMessage) {
  if (m.role === 'tool') return { role: 'tool', content: m.content, tool_name: m.tool_name };
  if (m.role === 'assistant') {
    const out: Record<string, unknown> = { role: 'assistant', content: m.content || '' };
    if (m.tool_calls?.length) {
      out.tool_calls = m.tool_calls.map((c) => ({
        function: { name: c.name, arguments: c.args }
      }));
    }
    return out;
  }
  return { role: m.role, content: m.content };
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  tools?: ToolSchema[];
  /** 是否开启思考链，默认关闭以降低延迟 */
  think?: boolean;
  /** 强制 JSON 输出（RSI 变异提案用） */
  json?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

async function callOllama(path: string, body: unknown, timeoutMs: number, signal?: AbortSignal) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error('AI_TIMEOUT')), timeoutMs);
  const onAbort = () => ctrl.abort(signal?.reason);
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(`${AI_CONFIG.ollamaHost}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: 'no-store'
    });
    if (!res.ok) throw new Error(`OLLAMA_HTTP_${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

/** 非流式对话（工具循环内部使用） */
export async function chat(messages: ChatMessage[], opts: ChatOptions = {}): Promise<ChatResult> {
  const body: Record<string, unknown> = {
    model: opts.model || AI_CONFIG.chatModel,
    messages: messages.map(toWire),
    stream: false,
    think: opts.think ?? false,
    options: { temperature: opts.temperature ?? 0.3, num_ctx: 8192 }
  };
  if (opts.tools?.length) body.tools = opts.tools;
  if (opts.json) body.format = 'json';

  const t0 = Date.now();
  const res = await callOllama('/api/chat', body, opts.timeoutMs ?? AI_CONFIG.chatTimeoutMs, opts.signal);
  const j = (await res.json()) as { message?: RawChatMessage; eval_count?: number; prompt_eval_count?: number; model?: string };
  const msg = j.message || {};
  return {
    content: (msg.content || '').trim(),
    thinking: (msg.thinking || '').trim(),
    toolCalls: normalizeToolCalls(msg.tool_calls),
    stats: {
      model: j.model || String(body.model),
      ms: Date.now() - t0,
      evalCount: j.eval_count,
      promptEvalCount: j.prompt_eval_count
    }
  };
}

export type StreamEvent =
  | { type: 'thinking'; text: string }
  | { type: 'content'; text: string }
  | { type: 'tool_calls'; calls: ToolCall[] }
  | { type: 'done'; stats: ChatStats; content: string; thinking: string };

/** 流式对话：逐段产出思考 / 正文 / 工具调用 */
export async function* chatStream(messages: ChatMessage[], opts: ChatOptions = {}): AsyncGenerator<StreamEvent> {
  const body: Record<string, unknown> = {
    model: opts.model || AI_CONFIG.chatModel,
    messages: messages.map(toWire),
    stream: true,
    think: opts.think ?? false,
    options: { temperature: opts.temperature ?? 0.3, num_ctx: 8192 }
  };
  if (opts.tools?.length) body.tools = opts.tools;

  const t0 = Date.now();
  const res = await callOllama('/api/chat', body, opts.timeoutMs ?? AI_CONFIG.chatTimeoutMs, opts.signal);
  if (!res.body) throw new Error('OLLAMA_EMPTY_STREAM');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let content = '';
  let thinking = '';
  let toolCalls: ToolCall[] = [];
  let stats: ChatStats = { model: String(body.model), ms: 0 };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      let chunk: { message?: RawChatMessage; done?: boolean; eval_count?: number; prompt_eval_count?: number; model?: string };
      try {
        chunk = JSON.parse(t);
      } catch {
        continue;
      }
      const m = chunk.message || {};
      if (m.thinking) {
        thinking += m.thinking;
        yield { type: 'thinking', text: m.thinking };
      }
      if (m.content) {
        content += m.content;
        yield { type: 'content', text: m.content };
      }
      if (m.tool_calls?.length) toolCalls = normalizeToolCalls(m.tool_calls);
      if (chunk.done) {
        stats = {
          model: chunk.model || String(body.model),
          ms: Date.now() - t0,
          evalCount: chunk.eval_count,
          promptEvalCount: chunk.prompt_eval_count
        };
      }
    }
  }

  if (toolCalls.length) yield { type: 'tool_calls', calls: toolCalls };
  yield { type: 'done', stats, content: content.trim(), thinking: thinking.trim() };
}

/** 文本嵌入（bge-m3，1024 维） */
export async function embed(texts: string | string[], timeoutMs = 30_000): Promise<number[][]> {
  const input = Array.isArray(texts) ? texts : [texts];
  const res = await callOllama('/api/embed', { model: AI_CONFIG.embedModel, input }, timeoutMs);
  const j = (await res.json()) as { embeddings?: number[][] };
  return j.embeddings || [];
}

export interface AiStatus {
  up: boolean;
  host: string;
  chatModel: string;
  embedModel: string;
  models: { name: string; size: string; caps: string[] }[];
  error?: string;
}

/** 运行时健康检查：Ollama 是否在线、目标模型是否已拉取 */
export async function aiStatus(): Promise<AiStatus> {
  const base: AiStatus = {
    up: false,
    host: AI_CONFIG.ollamaHost,
    chatModel: AI_CONFIG.chatModel,
    embedModel: AI_CONFIG.embedModel,
    models: []
  };
  try {
    const res = await fetch(`${AI_CONFIG.ollamaHost}/api/tags`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (!res.ok) return { ...base, error: `HTTP ${res.status}` };
    const j = (await res.json()) as { models?: { name: string; details?: { parameter_size?: string }; capabilities?: string[] }[] };
    const models = (j.models || []).map((m) => ({
      name: m.name,
      size: m.details?.parameter_size || '',
      caps: m.capabilities || []
    }));
    const hasChat = models.some((m) => m.name === AI_CONFIG.chatModel);
    return {
      ...base,
      up: true,
      models,
      error: hasChat ? undefined : `未找到模型 ${AI_CONFIG.chatModel}，请先 ollama pull`
    };
  } catch (e) {
    return { ...base, error: e instanceof Error ? e.message : 'OLLAMA_UNREACHABLE' };
  }
}
