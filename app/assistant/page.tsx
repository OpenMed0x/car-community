import type { Metadata } from 'next';
import AssistantClient from './AssistantClient';

export const metadata: Metadata = {
  title: 'AI 汽车助手',
  description: '本地 qwen3.5 驱动的汽车助手：站内工具调用、长期记忆、沙箱计算与 MCP 开放能力。'
};

export default function Page() {
  return <AssistantClient />;
}
