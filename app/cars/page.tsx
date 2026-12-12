import type { Metadata } from 'next';
import { Suspense } from 'react';
import CarsRoute from './CarsRoute';

export const metadata: Metadata = {
  title: '车型大全',
  description: '按品牌、价格、级别、能源类型筛选在售车型，查看指导价、销量与口碑评分。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <CarsRoute />
    </Suspense>
  );
}
