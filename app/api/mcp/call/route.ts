import { NextResponse } from 'next/server';
import { executeTool } from '@/lib/ai/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 工具执行桥：stdio MCP server 与外部客户端都走这里，保证与网页助手同源同口径 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: string; args?: Record<string, unknown> };
  if (!body.name) return NextResponse.json({ ok: false, text: '缺少工具名 name' }, { status: 400 });
  const r = await executeTool(body.name, body.args || {});
  return NextResponse.json(r);
}
