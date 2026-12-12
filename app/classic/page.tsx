import type { Metadata } from 'next';
import { Suspense } from 'react';
import LegendList from '@/components/LegendList';

export const metadata: Metadata = {
  title: '全球古董车典藏',
  description: '全球古董车展厅：战前经典、黄金年代赛道传奇与限量收藏级名车，按产地与年代筛选。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <LegendList isSuper={false} />
    </Suspense>
  );
}
