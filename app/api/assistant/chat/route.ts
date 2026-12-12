import { NextResponse } from 'next/server';
import { runAgent, type AgentEvent } from '@/lib/ai/agent';
import { appendSession, dropLastTurn, factFromUserText, getSession, worthRemembering } from '@/lib/ai/memory';
import { loadState } from '@/lib/ai/rsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

interface Body {
  message?: string;
  sessionId?: string;
  memory?: boolean;
  /** 重新生成：先摘掉会话里上一轮问答，再重算 */
  regenerate?: boolean;
}

/** 流式对话：SSE 推送 记忆命中 / 思考 / 正文 / 工具调用 / 结束 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const message = (body.message || '').trim();
  const sessionId = (body.sessionId || 'default').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'default';
  const useMemory = body.memory !== false;

  if (!message) return NextResponse.json({ error: '消息不能为空' }, { status: 400 });
  if (message.length > 2000) return NextResponse.json({ error: '消息过长（上限 2000 字）' }, { status: 400 });

  /* 重新生成：先把上一轮问答从会话里摘掉，再按正常路径重算并写回 */
  if (body.regenerate) await dropLastTurn(sessionId);

  /* 历史会话 */
  const history = await getSession(sessionId, 60);
  const historyMessages = history
    .filter((h) => h.role === 'user' || h.role === 'assistant')
    .slice(-8)
    .map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content }));

  let genome;
  try {
    genome = (await loadState()).current;
  } catch {
    genome = undefined;
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (e: AgentEvent | { type: string; [k: string]: unknown }) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        const result = await runAgent(historyMessages, message, {
          genome,
          sessionId,
          stream: true,
          noMemory: !useMemory,
          onEvent: send
        });

        /* 落库：会话记忆 */
        const ts = new Date().toISOString();
        await appendSession(sessionId, { role: 'user', content: message, ts });
        await appendSession(sessionId, {
          role: 'assistant',
          content: result.answer,
          ts: new Date().toISOString(),
          meta: {
            tools: result.toolCalls.map((t) => t.name),
            genome: genome?.version,
            ms: result.ms
          }
        });

        /* 长期记忆：只记用户自述类信息 */
        if (useMemory) {
          try {
            const pick = worthRemembering(message);
            if (pick.hit) {
              const fact = await addFactSafe(factFromUserText(message, pick.tags), pick.tags, sessionId);
              send({ type: 'memory_write', fact: fact ? { id: fact.id, text: fact.text } : null });
            }
          } catch {
            /* 记忆写入失败不影响回答 */
          }
        }

        send({ type: 'close' });
      } catch (e) {
        send({ type: 'error', text: e instanceof Error ? e.message : String(e) });
        send({ type: 'close' });
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {
          /* 已关闭 */
        }
      }
    }
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no'
    }
  });
}

async function addFactSafe(text: string, tags: string[], sessionId: string) {
  const { addFact } = await import('@/lib/ai/memory');
  return await addFact(text, { tags, source: 'auto', sessionId });
}
