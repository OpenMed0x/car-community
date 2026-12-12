'use client';

import { useSearchParams } from 'next/navigation';
import CarsClient, { type CarFilters } from './CarsClient';

function parse(sp: URLSearchParams): CarFilters {
  const list = (key: string) => (sp.get(key) || '').split(',').filter(Boolean);
  return {
    brands: list('brand'),
    levels: list('level'),
    energies: list('energy'),
    min: sp.has('min') ? Number(sp.get('min')) : null,
    max: sp.has('max') ? Number(sp.get('max')) : null,
    band: sp.get('band') || '',
    q: sp.get('q') || '',
    sort: sp.get('sort') || 'hot',
    favOnly: sp.get('fav') === '1'
  };
}

export default function CarsRoute() {
  const sp = useSearchParams();
  const key = sp.toString();
  // key 变化时重新挂载，保证从顶部搜索框跳转能应用新的关键词
  return <CarsClient key={key} initial={parse(new URLSearchParams(key))} />;
}
