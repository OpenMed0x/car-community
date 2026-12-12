'use client';

import { useSearchParams } from 'next/navigation';
import UsedClient, { type UsedFilters } from './UsedClient';

function parse(sp: URLSearchParams): UsedFilters {
  return {
    brand: sp.get('brand') || '',
    band: sp.get('band') || '',
    year: sp.get('year') || '',
    mileage: sp.get('mileage') || '',
    city: sp.get('city') || '',
    grade: sp.get('grade') || '',
    certified: sp.get('certified') === '1',
    sort: sp.get('sort') || 'price-asc'
  };
}

export default function UsedRoute() {
  const sp = useSearchParams();
  const key = sp.toString();
  return <UsedClient key={key} initial={parse(new URLSearchParams(key))} />;
}
