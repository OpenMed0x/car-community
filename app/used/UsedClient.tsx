'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import UsedCard from '@/components/UsedCard';
import { getBrand, getModel, usedCars, usedGrades } from '@/lib/data';
import { uniq } from '@/lib/utils';

export interface UsedFilters {
  brand: string;
  band: string;
  year: string;
  mileage: string;
  city: string;
  grade: string;
  certified: boolean;
  sort: string;
}

const BANDS = [
  { l: '10 万以下', min: 0, max: 10 },
  { l: '10-20 万', min: 10, max: 20 },
  { l: '20-30 万', min: 20, max: 30 },
  { l: '30-50 万', min: 30, max: 50 },
  { l: '50 万以上', min: 50, max: 9999 }
];

const YEAR_OPTS = [
  { v: '2024', l: '2024 年' },
  { v: '2023', l: '2023 年' },
  { v: '2022', l: '2022 年' },
  { v: 'old', l: '2021 年及以前' }
];

const MILEAGE_OPTS = [
  { v: 'low', l: '3 万公里以下' },
  { v: 'mid', l: '3-5 万公里' },
  { v: 'high', l: '5 万公里以上' }
];

const SORTS = [
  { k: 'price-asc', l: '价格低到高' },
  { k: 'price-desc', l: '价格高到低' },
  { k: 'year', l: '年份新' },
  { k: 'mileage', l: '里程少' },
  { k: 'save', l: '折扣大' }
];

export default function UsedClient({ initial }: { initial: UsedFilters }) {
  const [f, setF] = useState<UsedFilters>(initial);

  const brandsList = uniq(usedCars.map((u) => getModel(u.modelId)!.brand));
  const cities = uniq(usedCars.map((u) => u.city));

  const list = useMemo(() => {
    const band = f.band === '' ? null : BANDS[Number(f.band)];
    const filtered = usedCars.filter((u) => {
      const m = getModel(u.modelId)!;
      if (f.brand && m.brand !== f.brand) return false;
      if (band && (u.price < band.min || u.price >= band.max)) return false;
      if (f.year === 'old' ? u.year >= 2021 : f.year && u.year !== Number(f.year)) return false;
      if (f.mileage === 'low' && u.mileage >= 3) return false;
      if (f.mileage === 'mid' && (u.mileage < 3 || u.mileage > 5)) return false;
      if (f.mileage === 'high' && u.mileage < 5) return false;
      if (f.city && u.city !== f.city) return false;
      if (f.grade && u.grade !== f.grade) return false;
      if (f.certified && !u.certified) return false;
      return true;
    });

    const sorters: Record<string, (a: (typeof usedCars)[0], b: (typeof usedCars)[0]) => number> = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      year: (a, b) => b.year - a.year || a.mileage - b.mileage,
      mileage: (a, b) => a.mileage - b.mileage,
      save: (a, b) => 1 - b.price / b.newPrice - (1 - a.price / a.newPrice)
    };
    return filtered.sort(sorters[f.sort] || sorters['price-asc']);
  }, [f]);

  const chipBlock = (
    label: string,
    values: { v: string; l: string }[],
    key: 'brand' | 'band' | 'year' | 'mileage' | 'city' | 'grade',
    allLabel: string
  ) => (
    <div className="filter-block">
      <h4>{label}</h4>
      <div className="filter-opts">
        <button className={`chip${!f[key] ? ' on' : ''}`} onClick={() => setF((p) => ({ ...p, [key]: '' }))}>
          {allLabel}
        </button>
        {values.map((x) => (
          <button
            key={x.v}
            className={`chip${f[key] === x.v ? ' on' : ''}`}
            onClick={() => setF((p) => ({ ...p, [key]: x.v }))}
          >
            {x.l}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>二手车</span>
          </div>
          <h1>二手车市场</h1>
        </div>
      </div>

      <main className="wrap">
        <div className="used-layout">
          <aside className="filters">
            <div className="filter-block">
              <h4>
                品牌{' '}
                <button
                  onClick={() =>
                    setF({ brand: '', band: '', year: '', mileage: '', city: '', grade: '', certified: false, sort: 'price-asc' })
                  }
                >
                  重置条件
                </button>
              </h4>
              <div className="filter-opts">
                <button className={`chip${!f.brand ? ' on' : ''}`} onClick={() => setF((p) => ({ ...p, brand: '' }))}>
                  全部品牌
                </button>
                {brandsList.map((b) => (
                  <button
                    key={b}
                    className={`chip${f.brand === b ? ' on' : ''}`}
                    onClick={() => setF((p) => ({ ...p, brand: b }))}
                  >
                    {getBrand(b).name}
                  </button>
                ))}
              </div>
            </div>

            {chipBlock('价格', BANDS.map((b, i) => ({ v: String(i), l: b.l })), 'band', '不限价格')}
            {chipBlock('上牌年份', YEAR_OPTS, 'year', '不限年份')}
            {chipBlock('行驶里程', MILEAGE_OPTS, 'mileage', '不限里程')}
            {chipBlock('所在城市', cities.map((c) => ({ v: c, l: c })), 'city', '全国')}
            {chipBlock('车况等级', usedGrades.map((g) => ({ v: g, l: g })), 'grade', '全部车况')}

            <div className="filter-block">
              <h4>车源类型</h4>
              <div className="filter-opts">
                <button
                  className={`chip${f.certified ? ' on' : ''}`}
                  onClick={() => setF((p) => ({ ...p, certified: !p.certified }))}
                >
                  只看官方认证
                </button>
              </div>
            </div>
          </aside>

          <section>
            <div className="results-bar">
              <div className="results-count">
                共找到 <b>{list.length}</b> 台车源
              </div>
              <div className="sorts">
                {SORTS.map((s) => (
                  <button
                    key={s.k}
                    className={`sort-btn${f.sort === s.k ? ' on' : ''}`}
                    onClick={() => setF((p) => ({ ...p, sort: s.k }))}
                  >
                    {s.l}
                  </button>
                ))}
              </div>
            </div>

            {list.length ? (
              <div className="used-grid">
                {list.map((u) => (
                  <UsedCard car={u} key={u.id} />
                ))}
              </div>
            ) : (
              <div className="empty" style={{ gridColumn: '1/-1' }}>
                <b>没有符合条件的车源</b>
                <p>试试放宽价格或里程条件</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
