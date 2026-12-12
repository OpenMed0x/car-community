import { NextResponse } from 'next/server';
import { EVAL_CASES, getLiveRun, listRuns, loadState, patchGenome, rollbackTo, runningEvolution, startEvolution } from '@/lib/ai/rsi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** RSI 面板状态：当前基因组、历史、进化记录（内存 + 磁盘合并）、进行中的运行 */
export async function GET() {
  const state = await loadState();
  const runs = await listRuns(12);
  return NextResponse.json({
    current: state.current,
    history: state.history.slice().reverse(),
    runs,
    running: runs.some((r) => r.status !== 'done' && r.status !== 'failed'),
    cases: EVAL_CASES.map((c) => ({ id: c.id, question: c.question, tag: c.tag, expectTools: c.expectTools, weight: c.weight }))
  });
}

interface Body {
  action?: 'evolve' | 'rollback' | 'patch' | 'run';
  version?: number;
  systemExtra?: string;
  toolHints?: Record<string, string>;
  temperature?: number;
  topK?: number;
  rationale?: string;
}

/** 触发进化 / 回滚 / 人工编辑 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  switch (body.action) {
    case 'evolve': {
      const running = runningEvolution();
      if (running) return NextResponse.json({ ok: false, error: '已有一轮进化在进行中', run: running }, { status: 409 });
      const run = await startEvolution();
      return NextResponse.json({ ok: true, run });
    }
    case 'rollback': {
      if (typeof body.version !== 'number') return NextResponse.json({ error: '需要 version' }, { status: 400 });
      const r = await rollbackTo(body.version);
      return NextResponse.json(r, { status: r.ok ? 200 : 400 });
    }
    case 'patch': {
      const g = await patchGenome({
        systemExtra: body.systemExtra,
        toolHints: body.toolHints,
        temperature: body.temperature,
        topK: body.topK,
        rationale: body.rationale || '人工编辑'
      });
      return NextResponse.json({ ok: true, genome: g });
    }
    case 'run': {
      const run = getLiveRun(String((body as unknown as { id?: string }).id || ''));
      return NextResponse.json({ ok: !!run, run });
    }
    default:
      return NextResponse.json({ error: '未知 action' }, { status: 400 });
  }
}
