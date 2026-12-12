'use client';

import { useSearchParams } from 'next/navigation';
import ToolsClient, { type ToolTab } from './ToolsClient';

const TABS: ToolTab[] = ['value', 'loan', 'vin', 'retention'];

export default function ToolsRoute() {
  const sp = useSearchParams();
  const key = sp.toString();
  const tab = TABS.includes(sp.get('tab') as ToolTab) ? (sp.get('tab') as ToolTab) : 'value';
  const model = sp.get('model') || '';
  const year = sp.get('year') || '';
  const mileage = sp.get('mileage') || '';
  const grade = sp.get('grade') || '';
  const city = sp.get('city') || '';

  return (
    <ToolsClient
      key={key}
      tab={tab}
      prefill={{ model, year, mileage, grade, city }}
    />
  );
}
