import type { Metadata } from 'next';
import { Suspense } from 'react';
import CommunityRoute from './CommunityRoute';

export const metadata: Metadata = {
  title: '技术社区',
  description: '全球跑车与古董车技术社区：发动机、底盘、材料、修复工艺与赛事档案的深度讨论。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <CommunityRoute />
    </Suspense>
  );
}
