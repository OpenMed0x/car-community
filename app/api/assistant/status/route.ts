import { NextResponse } from 'next/server';
import { aiStatus } from '@/lib/ai/ollama';
import { AI_CONFIG } from '@/lib/ai/config';
import { toolCacheStats, toolCatalog } from '@/lib/ai/tools';
import { loadState } from '@/lib/ai/rsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** 助手运行状态：模型、工具、基因组、数据目录 */
export async function GET() {
  const [status, state] = await Promise.all([aiStatus(), loadState().catch(() => null)]);
  return NextResponse.json({
    ai: status,
    config: {
      model: AI_CONFIG.chatModel,
      embedModel: AI_CONFIG.embedModel,
      maxToolSteps: AI_CONFIG.maxToolSteps,
      dataDir: AI_CONFIG.dataDir,
      think: AI_CONFIG.think
    },
    tools: toolCatalog(),
    cache: toolCacheStats(),
    genome: state?.current ?? null,
    genomeHistory: state?.history?.length ?? 0
  });
}
