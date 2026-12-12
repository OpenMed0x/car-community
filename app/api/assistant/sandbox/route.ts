import { NextResponse } from 'next/server';
import { runSandbox } from '@/lib/ai/sandbox';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 沙箱试跑：界面里可以直接写代码验证隔离与超时 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { code?: string; timeoutMs?: number };
  const code = (body.code || '').trim();
  if (!code) return NextResponse.json({ ok: false, error: '代码不能为空', value: null, logs: [], ms: 0 }, { status: 400 });
  const r = await runSandbox(code, { timeoutMs: body.timeoutMs });
  return NextResponse.json(r);
}
