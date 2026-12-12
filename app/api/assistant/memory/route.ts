import { NextResponse } from 'next/server';
import { addFact, clearSession, deleteFact, listFacts, listSessions } from '@/lib/ai/memory';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 记忆面板：长期事实 + 会话列表 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 40, 1), 200);
  const [facts, sessions] = await Promise.all([listFacts(limit), listSessions()]);
  return NextResponse.json({
    facts: facts.map((f) => ({
      id: f.id,
      text: f.text,
      tags: f.tags,
      source: f.source,
      ts: f.ts,
      hasVec: !!f.vec,
      dim: f.dim
    })),
    sessions
  });
}

/** 手工写入一条记忆 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { text?: string; tags?: string[] };
  const text = (body.text || '').trim();
  if (!text) return NextResponse.json({ error: '内容不能为空' }, { status: 400 });
  const fact = await addFact(text, { tags: body.tags || [], source: 'user' });
  return NextResponse.json({ ok: true, fact: { id: fact.id, text: fact.text, hasVec: !!fact.vec } });
}

/** 删除记忆条目或清空会话 */
export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const sessionId = url.searchParams.get('sessionId');
  if (sessionId) {
    await clearSession(sessionId);
    return NextResponse.json({ ok: true, cleared: sessionId });
  }
  if (!id) return NextResponse.json({ error: '需要 id 或 sessionId' }, { status: 400 });
  const ok = await deleteFact(id);
  return NextResponse.json({ ok });
}
