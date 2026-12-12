/* =========================================================
   沙箱执行器（服务端侧）
   - 子进程 + Node permission model + vm 受限上下文
   - 禁 fs 写、禁子进程、禁 worker、限内存、硬超时
   - 代码经 stdin 传入，执行器本身不需要写临时文件
   ========================================================= */

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';

export interface SandboxResult {
  ok: boolean;
  value: unknown;
  logs: string[];
  ms: number;
  error?: string;
}

export interface SandboxOptions {
  purpose?: string;
  timeoutMs?: number;
  memoryMb?: number;
}

const RUNNER = path.join(process.cwd(), 'lib', 'ai', 'sandbox-runner.mjs');
const MAX_CODE = 20_000;

export async function runSandbox(code: string, opts: SandboxOptions = {}): Promise<SandboxResult> {
  const t0 = Date.now();
  if (!code || !code.trim()) return { ok: false, value: null, logs: [], ms: 0, error: '代码为空' };
  if (code.length > MAX_CODE) return { ok: false, value: null, logs: [], ms: 0, error: `代码超过 ${MAX_CODE} 字符上限` };

  const timeoutMs = Math.min(Math.max(opts.timeoutMs ?? 3000, 500), 10_000);
  const memoryMb = Math.min(Math.max(opts.memoryMb ?? 128, 64), 512);

  const args = [
    '--permission',
    `--allow-fs-read=${RUNNER}`,
    `--max-old-space-size=${memoryMb}`,
    '--no-warnings',
    '--disable-warning=ExperimentalWarning',
    RUNNER
  ];

  return await new Promise<SandboxResult>((resolve) => {
    /* 清空环境变量：避免外部注入的 --require 预加载与代理配置进入沙箱 */
    const env: NodeJS.ProcessEnv = { PATH: '', TMPDIR: '', HOME: '', NODE_OPTIONS: '', NODE_ENV: 'production' };
    const child = spawn(process.execPath, args, {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
      env
    }) as ChildProcessWithoutNullStreams;

    let out = '';
    let err = '';
    let settled = false;
    const finish = (r: SandboxResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        child.kill('SIGKILL');
      } catch {
        /* 已退出 */
      }
      resolve(r);
    };

    const timer = setTimeout(() => {
      finish({ ok: false, value: null, logs: [], ms: Date.now() - t0, error: `执行超时（>${timeoutMs}ms），已终止沙箱进程` });
    }, timeoutMs + 400);

    child.stdout.on('data', (d) => {
      out += d;
    });
    child.stderr.on('data', (d) => {
      err += d;
    });
    child.on('error', (e) => finish({ ok: false, value: null, logs: [], ms: Date.now() - t0, error: e.message }));
    child.on('close', () => {
      if (settled) return;
      try {
        const parsed = JSON.parse(out.trim() || '{}') as Partial<SandboxResult>;
        if (typeof parsed.ok !== 'boolean') throw new Error('bad payload');
        finish({
          ok: parsed.ok,
          value: parsed.value ?? null,
          logs: parsed.logs || [],
          ms: parsed.ms ?? Date.now() - t0,
          error: parsed.error
        });
      } catch {
        const detail = (err || out || '').trim();
        const timedOut = !detail || /SIGTERM|SIGKILL|ERR_SCRIPT_EXECUTION_TIMEOUT/.test(detail);
        finish({
          ok: false,
          value: null,
          logs: [],
          ms: Date.now() - t0,
          error: timedOut
            ? `执行超时或被强制终止（常见原因：死循环、内存超限；上限 ${timeoutMs}ms / ${memoryMb}MB）`
            : detail.slice(0, 400)
        });
      }
    });

    child.stdin.on('error', () => {
      /* 子进程提前退出时忽略 EPIPE */
    });
    child.stdin.write(JSON.stringify({ code, purpose: opts.purpose || '', timeoutMs: timeoutMs - 300 }));
    child.stdin.end();
  });
}
