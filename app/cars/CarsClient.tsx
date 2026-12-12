'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import CarCard from '@/components/CarCard';
import CompareBar from '@/components/CompareBar';
import { brands, energies, getBrand, levels, models, priceBands } from '@/lib/data';
import { useFavorites } from '@/lib/stores';

export interface CarFilters {
  brands: string[];
  levels: string[];
  energies: string[];
  min: number | null;
  max: number | null;
  band: string;
  q: string;
  sort: string;
  favOnly: boolean;
}

const SORTS = [
  { k: 'hot', label: '综合推荐' },
  { k: 'price-asc', label: '价格低到高' },
  { k: 'price-desc', label: '价格高到低' },
  { k: 'sales', label: '销量优先' },
  { k: 'score', label: '口碑评分' }
];

type View = 'grid' | 'list';

export default function CarsClient({ initial }: { initial: CarFilters }) {
  const [f, setF] = useState<CarFilters>(initial);
  const [view, setView] = useState<View>('grid');
  const [pMin, setPMin] = useState(initial.min !== null ? String(initial.min) : '');
  const [pMax, setPMax] = useState(initial.max !== null ? String(initial.max) : '');
  const { isFav } = useFavorites();

  const toggleIn = (key: 'brands' | 'levels' | 'energies', v: string) =>
    setF((prev) => ({
      ...prev,
      favOnly: key === 'brands' ? false : prev.favOnly,
      [key]: prev[key].includes(v) ? prev[key].filter((x) => x !== v) : [...prev[key], v]
    }));

  const list = useMemo(() => {
    const filtered = models.filter((m) => {
      if (f.brands.length && !f.brands.includes(m.brand)) return false;
      if (f.levels.length && !f.levels.includes(m.level)) return false;
      if (f.energies.length && !f.energies.includes(m.energy)) return false;
      if (f.min !== null && m.priceMax < f.min) return false;
      if (f.max !== null && m.priceMin > f.max) return false;
      if (f.q) {
        const hay = `${m.full} ${getBrand(m.brand).name} ${m.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(f.q.toLowerCase())) return false;
      }
      if (f.favOnly && !isFav(m.id)) return false;
      return true;
    });

    const sorters: Record<string, (a: (typeof models)[0], b: (typeof models)[0]) => number> = {
      hot: (a, b) => b.hot - a.hot,
      'price-asc': (a, b) => a.priceMin - b.priceMin,
      'price-desc': (a, b) => b.priceMax - a.priceMax,
      sales: (a, b) => b.sales - a.sales,
      score: (a, b) => b.score - a.score
    };
    return filtered.sort(sorters[f.sort] || sorters.hot);
  }, [f, isFav]);

  const activeTags = [
    ...f.brands.map((id) => getBrand(id).name),
    ...f.levels,
    ...f.energies,
    ...(f.band ? [f.band] : [])
  ];

  const reset = () => {
    setF({
      brands: [],
      levels: [],
      energies: [],
      min: null,
      max: null,
      band: '',
      q: '',
      sort: 'hot',
      favOnly: false
    });
    setPMin('');
    setPMax('');
  };

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>车型库</span>
          </div>
          <h1>车型大全</h1>
        </div>
      </div>

      <main className="wrap">
        <div className="cars-layout">
          <aside className="filters">
            <div className="filter-block">
              <h4>
                品牌 <button onClick={reset}>重置全部</button>
              </h4>
              <div className="filter-opts">
                {brands.map((b) => (
                  <button
                    key={b.id}
                    className={`chip${f.brands.includes(b.id) ? ' on' : ''}`}
                    onClick={() => toggleIn('brands', b.id)}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <h4>价格区间</h4>
              <div className="filter-opts">
                {priceBands.map((p) => (
                  <button
                    key={p.label}
                    className={`chip${f.band === p.label ? ' on' : ''}`}
                    onClick={() =>
                      setF((prev) =>
                        prev.band === p.label
                          ? { ...prev, band: '', min: null, max: null }
                          : { ...prev, band: p.label, min: p.min, max: p.max }
                      )
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="price-inputs">
                <input
                  type="number"
                  min="0"
                  placeholder="最低价"
                  inputMode="decimal"
                  value={pMin}
                  onChange={(e) => setPMin(e.target.value)}
                />
                <span style={{ color: '#9aa1ac' }}>-</span>
                <input
                  type="number"
                  min="0"
                  placeholder="最高价"
                  inputMode="decimal"
                  value={pMax}
                  onChange={(e) => setPMax(e.target.value)}
                />
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    const a = parseFloat(pMin);
                    const b = parseFloat(pMax);
                    setF((prev) => ({
                      ...prev,
                      band: '',
                      min: Number.isNaN(a) ? null : a,
                      max: Number.isNaN(b) ? null : b
                    }));
                  }}
                >
                  确定
                </button>
              </div>
            </div>

            <div className="filter-block">
              <h4>级别</h4>
              <div className="filter-opts">
                {levels.map((l) => (
                  <button
                    key={l}
                    className={`chip${f.levels.includes(l) ? ' on' : ''}`}
                    onClick={() => toggleIn('levels', l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <h4>能源类型</h4>
              <div className="filter-opts">
                {energies.map((e) => (
                  <button
                    key={e}
                    className={`chip${f.energies.includes(e) ? ' on' : ''}`}
                    onClick={() => toggleIn('energies', e)}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <section>
            <div className="results-bar">
              <div className="results-count">
                共找到 <b>{list.length}</b> 款车型
                {f.q ? `，关键词「${f.q}」` : ''}
                {f.favOnly ? '（我的关注）' : ''}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="sorts">
                  {SORTS.map((s) => (
                    <button
                      key={s.k}
                      className={`sort-btn${f.sort === s.k ? ' on' : ''}`}
                      onClick={() => setF((prev) => ({ ...prev, sort: s.k }))}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="view-toggle">
                  <button
                    className={view === 'grid' ? 'on' : ''}
                    aria-label="网格视图"
                    title="网格视图"
                    onClick={() => setView('grid')}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="3" y="3" width="7" height="7" rx="1.5" />
                      <rect x="14" y="3" width="7" height="7" rx="1.5" />
                      <rect x="3" y="14" width="7" height="7" rx="1.5" />
                      <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    </svg>
                  </button>
                  <button
                    className={view === 'list' ? 'on' : ''}
                    aria-label="列表视图"
                    title="列表视图"
                    onClick={() => setView('list')}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="3" y="4" width="18" height="4" rx="1.5" />
                      <rect x="3" y="10" width="18" height="4" rx="1.5" />
                      <rect x="3" y="16" width="18" height="4" rx="1.5" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {activeTags.map((t) => (
                <span className="chip on" style={{ cursor: 'default' }} key={t}>
                  {t}
                </span>
              ))}
            </div>

            {list.length ? (
              <div className={`car-grid${view === 'list' ? ' list-view' : ''}`}>
                {list.map((m) => (
                  <CarCard model={m} key={m.id} listView={view === 'list'} />
                ))}
              </div>
            ) : (
              <div className="car-grid">
                <div className="empty" style={{ gridColumn: '1/-1' }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.6-3.6" />
                  </svg>
                  <b>没有符合条件的车型</b>
                  <p>试着放宽价格区间或取消部分筛选条件</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <CompareBar />
    </>
  );
}
