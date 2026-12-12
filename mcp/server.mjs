#!/usr/bin/env node
/* =========================================================
   MCP server（stdio）
   把站内 15 个汽车工具暴露给 Claude Desktop / Cursor / Cline 等客户端。
   工具实现与网页 AI 助手完全同源：这里只做 MCP ↔ 站内 API 的桥接。

   用法：
     npm run mcp                     # 站点需已启动（默认 :3000 或 BASE_URL 指定）
     BASE_URL=http://127.0.0.1:3100 npm run mcp
   ========================================================= */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

async function loadTools() {
  const res = await fetch(`${BASE}/api/mcp/tools`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`工具清单获取失败：HTTP ${res.status}`);
  const j = await res.json();
  return j.tools || [];
}

const server = new Server(
  { name: 'motor-depot', version: '1.0.0' },
  { capabilities: { tools: {} }, instructions: '汽车仓库 · 全球跑车与古董车技术社区的本地工具集：车型、藏品、二手车、估值、车贷、VIN、保值率、技术档案、记忆与沙箱计算。' }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools = await loadTools();
  return {
    tools: tools.map((t) => ({
      name: t.function.name,
      description: t.function.description,
      inputSchema: t.function.parameters
    }))
  };
});

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    const res = await fetch(`${BASE}/api/mcp/call`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, args: args || {} }),
      signal: AbortSignal.timeout(30_000)
    });
    const r = await res.json();
    const text = String(r.text ?? JSON.stringify(r));
    return {
      content: [{ type: 'text', text }],
      isError: r.ok === false
    };
  } catch (e) {
    return {
      content: [{ type: 'text', text: `调用失败：${e instanceof Error ? e.message : String(e)}（站点是否已启动？BASE_URL=${BASE}）` }],
      isError: true
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(`[motor-depot-mcp] 已连接 stdio，工具来自 ${BASE}`);
