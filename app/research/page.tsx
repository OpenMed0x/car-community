import type { Metadata } from 'next';
import { Suspense } from 'react';
import ResearchRoute from './ResearchRoute';

export const metadata: Metadata = {
  title: '技术档案库',
  description: '技术发烧友的跑车与古董车档案库：按年代、产地与结构类型索引的深度技术专题。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <ResearchRoute />
    </Suspense>
  );
}
