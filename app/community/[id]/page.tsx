import type { Metadata } from 'next';
import TopicDetail from './TopicDetail';
import { topics } from '@/lib/data';

interface Params {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return topics.map((t) => ({ id: t.id }));
}

/* 用户新发的话题只存在浏览器本地，构建期无法预渲染，需允许运行时按需渲染 */
export const dynamicParams = true;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const t = topics.find((x) => x.id === id);
  return {
    title: t ? t.title : '话题详情',
    description: t ? t.summary : '全球跑车与古董车技术社区的话题详情与深度讨论。'
  };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  return <TopicDetail id={id} />;
}
