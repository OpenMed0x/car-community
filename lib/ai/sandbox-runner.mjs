/* =========================================================
   沙箱执行器（子进程侧）
   - 从 stdin 读取 { code }，在 vm 受限上下文中执行
   - 只暴露纯计算能力：无 require / 无 process / 无网络 / 无文件系统
   - 结果以 JSON 写回 stdout
   ========================================================= */

import vm from 'node:vm';

const MAX_LOG = 40;
const MAX_LOG_LEN = 400;

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.on('data', (c) => chunks.push(c));
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    process.stdin.on('error', reject);
  });
}

function safeValue(v, depth = 0) {
  if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') {
    return typeof v === 'string' && v.length > 2000 ? `${v.slice(0, 2000)}…` : v;
  }
  if (typeof v === 'undefined') return null;
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'function') return '[Function]';
  if (depth > 4) return '[Deep]';
  if (Array.isArray(v)) return v.slice(0, 200).map((x) => safeValue(x, depth + 1));
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') {
    const out = {};
    let n = 0;
    for (const k of Object.keys(v)) {
      if (n++ >= 60) break;
      out[k] = safeValue(v[k], depth + 1);
    }
    return out;
  }
  return String(v);
}

function makeConsole(logs) {
  const push = (level) => (...args) => {
    if (logs.length >= MAX_LOG) return;
    const line = args
      .map((a) => {
        try {
          return typeof a === 'string' ? a : JSON.stringify(safeValue(a));
        } catch {
          return String(a);
        }
      })
      .join(' ');
    logs.push(`${level > 0 ? '' : ''}${line}`.slice(0, MAX_LOG_LEN));
  };
  return { log: push(0), info: push(0), warn: push(0), error: push(1), table: push(0) };
}

const main = async () => {
  const t0 = Date.now();
  let payload;
  try {
    payload = JSON.parse(await readStdin());
  } catch {
    process.stdout.write(JSON.stringify({ ok: false, error: '沙箱输入不是合法 JSON', logs: [], value: null, ms: 0 }));
    return;
  }
  const code = String(payload.code || '');
  const timeout = Math.min(Math.max(Number(payload.timeoutMs) || 1800, 300), 8000);
  const logs = [];
  const sandbox = {
    Math,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Date,
    RegExp,
    Map,
    Set,
    Symbol,
    Error,
    TypeError,
    RangeError,
    isNaN,
    isFinite,
    parseFloat,
    parseInt,
    console: makeConsole(logs)
  };
  const ctx = vm.createContext(sandbox, {
    name: 'car-sandbox',
    codeGeneration: { strings: false, wasm: false }
  });

  try {
    const fn = vm.runInContext(`(function(){\n${code}\n})`, ctx, { timeout, filename: 'sandbox.js' });
    const value = fn.call(ctx);
    process.stdout.write(JSON.stringify({ ok: true, value: safeValue(value), logs, ms: Date.now() - t0 }));
  } catch (e) {
    const msg = e && e.message ? String(e.message) : String(e);
    process.stdout.write(JSON.stringify({ ok: false, error: msg.slice(0, 500), logs, value: null, ms: Date.now() - t0 }));
  }
};

main();
