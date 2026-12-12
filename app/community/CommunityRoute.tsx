'use client';

import { useSearchParams } from 'next/navigation';
import CommunityClient from './CommunityClient';

export default function CommunityRoute() {
  const sp = useSearchParams();
  const key = sp.toString();
  return <CommunityClient key={key} initialCat={sp.get('cat') || '全部'} />;
}
