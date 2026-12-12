# 汽车仓库 · MOTOR DEPOT

面向**全球跑车与古董车技术发烧友**的机械档案社区：以技术档案、修复讨论与藏品研究为主轴，同时保留在售车型库、二手车市场和四项购车工具。
视觉为**机械图纸风**：铸铁灰底 + 安全橙警示色 + 图纸青标注，等宽字体、四角角标、尺寸线与仪表刻度，车厢剖视式线稿插画。

技术栈：**Next.js 16（App Router · Turbopack）· React 19 · TypeScript（strict）**。内容页全静态预渲染（SSG），车辆插画全部为内联 SVG。

站内还带一个**本地大模型驱动的 AI 汽车助手**：qwen3.5（Ollama）+ 15 个站内工具 + 长期记忆（bge-m3 向量检索）+ 代码沙箱 + 可回滚的 RSI 自我改进，同一批工具通过 **MCP** 对外开放。

## 本地运行

```bash
npm install
npm run dev          # 开发模式 http://localhost:3000
npm run build        # 生产构建（预渲染 46+ 个路径）
npm start            # 生产服务 http://localhost:3000
npm run typecheck    # tsc --noEmit
```

端口被占用时：`npm run dev -- -p 3100`。

AI 助手需要本机 Ollama（页面会自动探测）：

```bash
ollama pull qwen3.5          # 对话 + 工具调用（约 6GB，Q4_K_M）
ollama pull bge-m3           # 长期记忆的向量索引（可选，缺失时退化为关键词检索）

# MCP：把同一批工具交给 Claude Desktop / Cursor / Cline
npm run mcp                  # 需先启动站点；BASE_URL 可指定端口
```

环境变量（都有默认值）：`OLLAMA_HOST`、`AI_MODEL`、`AI_EMBED_MODEL`、`AI_MAX_TOOL_STEPS`、`AI_CHAT_TIMEOUT_MS`、`AI_MEMORY_TOPK`、`AI_DATA_DIR`、`AI_THINK`；RSI 另有 `RSI_CASE_TIMEOUT_MS`（单个评估用例硬上限，默认 300000）与 `RSI_EVAL_CONCURRENCY`（默认 1，串行）、`RSI_SAMPLES`（每例采样次数，默认 1；设为 3 取中位数可显著降噪，时间线性增长）；工具层另有 `AI_TOOL_CACHE_TTL_MS`（结果缓存，默认 300000）。

`AI_THINK=1` 会让 qwen3.5 输出推理过程，助手页出现可折叠的「思考」块（更慢但能看推理）；默认关闭。

RSI 每一轮进化写在 `.data/rsi/runs/<runId>.json`，每完成一个用例就落盘一次；服务重启后，未跑完的轮次会被标记为「进程重启中断」而不是永久卡在「评估中」。串行评估 5 个用例约 10 分钟（基线 + 复评各一轮），页面每 2.5 秒刷新一次进度。任一用例超时/失败都会让本轮判为「评估不可信」并拒绝采纳——避免在噪声上进化。

## 目录结构

```
.
├── app/
│   ├── layout.tsx              # 根布局：metadata、SiteHeader / SiteFooter / ToastHost
│   ├── page.tsx                # 首页：轮播、快速找车、销量榜、品牌馆、典藏入口、热门车型、新能源、资讯、口碑、二手车精选、工具卡
│   ├── globals.css             # 仅 @import 四层样式（基础 / 主题 / AI / 机械语汇）
│   ├── icon.svg
│   ├── styles/
│   │   ├── style.css           # 设计系统与组件样式（断点 1080 / 820 / 560）
│   │   ├── collector.css       # 暗色令牌层：铸铁灰 + 安全橙 + 图纸青
│   │   └── mech.css            # 机械语汇层：网格、角标、编号导航、刻度、等宽数值
│   ├── cars/
│   │   ├── page.tsx + CarsRoute.tsx + CarsClient.tsx    # 车型库（URL 参数驱动）
│   │   └── [id]/page.tsx                                # 车型详情（SSG 30）
│   ├── classic/page.tsx                                 # 全球古董车展厅
│   ├── supercar/page.tsx                                # 全球超跑天梯
│   ├── legends/[type]/[id]/page.tsx                     # 藏品详情（classic / super 共用，SSG 28）
│   ├── used/
│   │   ├── page.tsx + UsedRoute.tsx + UsedClient.tsx    # 二手车市场
│   │   └── [id]/page.tsx                                # 二手车详情（SSG 18）
│   ├── tools/
│   │   ├── page.tsx + ToolsRoute.tsx + ToolsClient.tsx  # 估值 / 车贷 / VIN / 保值率
│   ├── community/
│   │   ├── page.tsx + CommunityRoute.tsx + CommunityClient.tsx + shared.ts
│   │   └── [id]/page.tsx + TopicDetail.tsx              # 话题详情（SSG 16 + 运行时承接本地新帖）
│   ├── research/page.tsx + ResearchRoute.tsx + ResearchClient.tsx
│   └── news/page.tsx + NewsClient.tsx / news/[id]/page.tsx (SSG 6)
│   ├── assistant/              # AI 助手（聊天 / 记忆 / 工具 / MCP）+ lab/（RSI 实验室）
│   └── api/                    # assistant/chat（SSE）、assistant/memory|status|sandbox|rsi、mcp/tools|call
├── lib/ai/
│   ├── ollama.ts               # qwen3.5 对话（流式 / 工具调用）+ bge-m3 嵌入 + 健康检查
│   ├── agent.ts                # 记忆检索 → 工具循环 → 回答；含幻觉守卫与确定性校正
│   ├── tools.ts                # 15 个站内工具（唯一实现，网页与 MCP 共用）
│   ├── memory.ts               # 会话 JSONL + 长期事实（向量 + 关键词混合检索）
│   ├── sandbox.ts / sandbox-runner.mjs   # 子进程 + Node permission + vm 双层沙箱
│   └── rsi.ts                  # 基因组、评估集、变异提案、精英保留与回滚
├── mcp/server.mjs              # stdio MCP server（MCP ↔ 站内 API 桥接）
├── components/                 # CarArt、CarCard、CarGallery、CarActions、CompareBar、InquiryForm、StickyBar、
│                               # LegendCard/List/Gallery/Actions、UsedCard/Gallery/InquiryForm、SiteHeader/Footer、ToastHost
├── lib/
│   ├── data.ts                 # 唯一数据源（带 interface 的具名导出 + 查询函数）
│   ├── utils.ts                # shade / priceText / money / stars / specsFor / mediaStyle / sortBy 等
│   ├── stores.ts               # localStorage 状态：收藏 / 对比 / 社区（useSyncExternalStore）
│   └── toast.ts                # ah:toast 自定义事件
├── public/                     # 静态资源
└── legacy/                     # 迁移前的静态站原始文件（仅作对照，不参与构建）
```

## 路由

| 路径 | 内容 |
| --- | --- |
| `/` | 首页 |
| `/cars?brand=&level=&energy=&q=&sort=&fav=1` | 车型库（品牌/价格/级别/能源多选、5 种排序、网格/列表面板、对比浮条） |
| `/cars/[id]` | 车型详情：5 角度画廊、版本表、15 项参数、口碑、竞品、询价、吸底条 |
| `/classic` `/supercar` | 古董车展厅（年代/产地）与超跑天梯（产地/动力 + 零百 TOP6） |
| `/legends/classic/[id]` `/legends/super/[id]` | 藏品详情：故事、参数、拍卖参考价、同类藏品 |
| `/used` | 二手车市场（7 个筛选维度 + 5 种排序） |
| `/used/[id]` | 二手车详情：车况评分、折旧、预约看车、相似车源 |
| `/tools?tab=value\|loan\|vin\|retention` | 四项工具，支持 `model/year/mileage/` 等参数预填 |
| `/community` | 技术社区：分类/排序/搜索、发帖、热榜、研究者榜 |
| `/community/[id]` | 话题详情：正文、点赞、楼层回复、相关藏品与相关话题 |
| `/research` | 技术档案库：类型 / 年代 / 产地三维筛选 + 详情弹窗 |
| `/news` `/news/[id]` | 资讯列表与正文（数据图块、标签、相关阅读） |
| `/assistant` | AI 汽车助手：流式对话、工具时间线、记忆面板、MCP 接入说明 |
| `/assistant/lab` | RSI 实验室：当前基因组、评估用例、进化记录与回滚 |
| `/api/assistant/chat` | SSE 流式对话（memory / thinking / content / tool / guard / done 事件） |
| `/api/assistant/memory` | 长期记忆与会话的增删查 |
| `/api/assistant/rsi` | 触发进化、回滚、人工编辑基因组 |
| `/api/mcp/tools` `/api/mcp/call` | MCP 工具清单与执行（与网页助手同源） |

## 已实现能力

- **在售车型库**：品牌多选、价格区间与自定义价、级别、能源、关键词、5 种排序、网格/列表切换；对比最多 3 款车型（10 行参数并排）。
- **全球古董车 / 超跑**：各 14 台藏品，产地与年代（动力）筛选、拍卖价 / 年份 / 加速 / 功率排序，超跑附零百 TOP6 榜。
- **二手车市场**：18 台车源，品牌、价格、上牌年份、里程、城市、车况、官方认证 7 维筛选；详情含车况三条进度、折扣分析与预约表单。
- **技术社区（核心）**：16 个技术话题 + 10 篇技术档案；可发帖、点赞、楼层回复，帖子/回复/点赞存于 `localStorage` 并用 `useSyncExternalStore` 跨组件同步。
- **购车工具箱**：估值（车龄/里程/车况/品牌/城市修正 + 相近车源）、车贷（等额本息/本金 + 分期表）、VIN（第 9 位校验 + WMI 厂商/年份/工厂码）、保值率 TOP12（点击带入估值器）。
- **SSG 预渲染**：车型 30、藏品 28、二手车 18、话题 16、资讯 6，全部在构建期生成静态 HTML；动态路由 `generateMetadata` 输出独立标题与描述。
- **响应式**：桌面多栏 / 平板 / 手机单栏；≤820px 导航自动变成可横向滑动的频道条，表格在容器内横向滚动。
- **AI 汽车助手**：本地 qwen3.5 驱动，15 个工具（车型检索 / 详情 / 对比 / 藏品 / 二手车 / 估值 / 车贷 / VIN / 保值率 / 话题 / 档案 / 记忆读写 / 沙箱），SSE 流式输出，工具调用可展开查看参数与原始返回。
- **记忆管理**：会话按 `sessionId` 落 JSONL 可回放；长期事实用 bge-m3 向量 + 关键词混合检索，界面可手动增删；用户提到预算 / 城市 / 在开的车时自动写入。
- **沙箱**：模型生成的 JS 在子进程里跑，Node permission model 禁文件系统与子进程、vm 上下文无 require / process / fetch，2 秒超时 + 128MB 上限，超时会被强制终止。
- **RSI 自我改进**：基因组（system 附加指令 / 工具使用提示 / temperature / topK）用 5 个固定用例确定性打分（工具命中 45% + 事实命中 30% + 数值精度 25%）；模型分析失败用例后提案变异，复评更高才采纳，全部留档可回滚。
- **MCP**：`npm run mcp` 起 stdio server，把同一批工具交给 Claude Desktop / Cursor 等客户端；工具实现只在 `lib/ai/tools.ts` 一处，网页与 MCP 口径一致。

## 关键实现说明

- **URL 参数驱动页面**：`page.tsx` 只做外壳，`xxxRoute.tsx` 用 `<Suspense>` 包住 `useSearchParams`，把查询串以 `key={...}` 传给客户端组件，参数变化时组件重挂载，避免状态与 URL 不一致。
- **localStorage 与 SSR 安全**：`lib/stores.ts` 统一 `createStore<T>`，`getServerSnapshot` 返回稳定空数组，杜绝 hydration mismatch；写入后通知所有订阅者。
- **提示条**：不再暴露全局 `toast()` 函数，改为派发 `ah:toast` 自定义事件，由 `ToastHost` 统一渲染。
- **本地新帖的可访问性**：`/community/[id]` 设 `dynamicParams = true`，构建期预渲染 16 个话题，用户新建的话题在运行时按需渲染（内容来自浏览器本地），并同步标签页标题。

### AI 层的几个关键决定

- **工具是唯一事实来源**：`lib/ai/tools.ts` 同时产出 LLM 的 JSON Schema 与执行器；MCP server 只做协议桥接（`/api/mcp/tools`、`/api/mcp/call`），不重复实现业务。
- **两道防幻觉**：① 回答里出现具体车名或金额、但本轮没有「非空检索结果」时，强制重跑一次并要求先检索；② 最终再做一次确定性校验——出现站内没有的品牌词或找不到出处的金额，直接替换为基于工具结果的老实回答（并说明未查到）。
- **空结果也是结果**：检索类工具查空时返回 `ok: true, empty: true`，并附上站内真实条目清单，避免模型用「查不到」当借口编造。
- **记忆不阻塞回答**：向量服务不可用时自动退化为关键词检索；写入失败只影响记忆，不影响本轮回答。
- **RSI 的质量约束**：只允许改白名单字段（systemExtra ≤ 600 字、toolHints 仅限已有工具、temperature 0–0.8、topK 2–8）；采纳阈值是分数提升 > 0.008，否则保留原基因组。

## 数据说明

`lib/data.ts` 是唯一数据源：18 品牌、30 在售车型、14 古董车、14 超跑、18 二手车、16 话题、10 技术档案、6 资讯、6 口碑。车型尺寸/续航/能耗等参数由 `lib/utils.ts` 的 `specsFor()` 按车型 ID 稳定生成；拍卖价、性能与车况均为示例数据。估值与保值率基于示例折旧模型并用现有车源校准，VIN 的 WMI 表仅收录常见品牌。这些结果只用于产品演示，真实交易请以官方登记、检测报告与金融机构合同为准。

## 后续可扩展方向

1. 接入真实车型 / 拍卖 / 二手车 API，替换 `lib/data.ts`，用真实成交数据校准估值模型。
2. 接入官方 VIN 数据库与贷款机构报价接口，替换示例 WMI 表与利率参数。
3. 把社区的 `localStorage` 换成真实后端（账号、发帖、回复、内容审核），支持车况报告上传、经销商地图与试驾预约。
4. 用 Server Actions + 数据库承载询价与预约表单，并接入图片 CDN 替换内联 SVG 插画。
5. AI 层：把 `lib/data.ts` 换成真实 API 后，工具实现即可直接对接；记忆换 SQLite/pgvector，RSI 扩成多代进化 + 交叉评估（避免单轮过拟合）。
