import type { Metadata } from 'next';
import LabClient from './LabClient';

export const metadata: Metadata = {
  title: 'RSI 实验室',
  description: '基因组、评估集与进化历史：让本地小模型按确定性打分自我改写提示词与工具提示。'
};

export default function Page() {
  return <LabClient />;
}
