import type { Metadata } from 'next';
import { Suspense } from 'react';
import ToolsRoute from './ToolsRoute';

export const metadata: Metadata = {
  title: '购车工具箱',
  description: '二手车估值、车贷计算、VIN 解析与保值率排行，四项购车工具一次搞定。'
};

export default function Page() {
  return (
    <Suspense fallback={<div className="wrap" style={{ minHeight: '60vh' }} />}>
      <ToolsRoute />
    </Suspense>
  );
}
