'use client';

import { useSearchParams } from 'next/navigation';
import ResearchClient from './ResearchClient';

export default function ResearchRoute() {
  const sp = useSearchParams();
  const key = sp.toString();
  return (
    <ResearchClient
      key={key}
      initial={{
        type: sp.get('type') || '全部',
        era: sp.get('era') || '全部',
        country: sp.get('country') || '全部'
      }}
    />
  );
}
