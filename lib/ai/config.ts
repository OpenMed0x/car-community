/* =========================================================
   AI 配置：模型、地址、能力开关
   - 全部可通过环境变量覆盖，默认指向本机 Ollama
   ========================================================= */

export const AI_CONFIG = {
  ollamaHost: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434',
  chatModel: process.env.AI_MODEL || 'qwen3.5:latest',
  embedModel: process.env.AI_EMBED_MODEL || 'bge-m3',
  /** 单轮工具循环上限，防止模型陷入无限调用 */
  maxToolSteps: Number(process.env.AI_MAX_TOOL_STEPS || 5),
  /** 对话超时（毫秒） */
  chatTimeoutMs: Number(process.env.AI_CHAT_TIMEOUT_MS || 180_000),
  /** 记忆检索默认条数 */
  memoryTopK: Number(process.env.AI_MEMORY_TOPK || 5),
  /**
   * 是否让 qwen3.5 输出思考过程（think）
   * 默认关闭：本地 9.7B 开启思考后单轮会多花 30–60s；打开后前端会出现「思考」折叠块
   */
  think: process.env.AI_THINK === '1' || process.env.AI_THINK === 'true',
  /** 数据目录（会话、长期记忆、RSI 基因组都落在这里） */
  dataDir: process.env.AI_DATA_DIR || '.data'
};

export type AiConfig = typeof AI_CONFIG;
