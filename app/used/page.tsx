import type { Metadata } from 'next';
import { Suspense } from 'react';
import UsedRoute from './UsedRoute';

export const metadata: Metadata = {
  title: '二手车市场',
  description: '二手车市场：按品牌、价格、年份、里程、城市与车况筛选在售车源，支持官方认证筛选。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <UsedRoute />
    </Suspense>
  );
}
