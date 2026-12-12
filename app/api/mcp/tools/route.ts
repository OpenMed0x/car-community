import { NextResponse } from 'next/server';
import { toolSchemas } from '@/lib/ai/tools';
import { loadState } from '@/lib/ai/rsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** MCP / stdio 桥接端读取工具清单（含当前基因组优化的提示词） */
export async function GET() {
  let hints: Record<string, string> = {};
  try {
    const state = await loadState();
    hints = state.current.toolHints || {};
  } catch {
    hints = {};
  }
  return NextResponse.json({ tools: toolSchemas(hints) });
}
