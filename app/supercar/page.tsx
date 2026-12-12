import type { Metadata } from 'next';
import { Suspense } from 'react';
import LegendList from '@/components/LegendList';

export const metadata: Metadata = {
  title: '全球超跑天梯榜',
  description: '全球 hypercar 性能天梯：零百加速、功率、极速与限量数量多维对比。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <LegendList isSuper />
    </Suspense>
  );
}
