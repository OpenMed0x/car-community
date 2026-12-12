'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import CarArt from './CarArt';
import LegendCard from './LegendCard';
import { classicEras, classics, getClassic, getSuper, supercars } from '@/lib/data';
import type { Classic, Supercar } from '@/lib/data';
import { priceText, uniq } from '@/lib/utils';

const SUPER_SORTS = [
  { k: 'accel', l: '加速最快' },
  { k: 'power', l: '功率最高' },
  { k: 'price-asc', l: '价格低到高' },
  { k: 'price-desc', l: '价格高到低' },
  { k: 'year', l: '最新款' }
];

const CLASSIC_SORTS = [
  { k: 'value-desc', l: '价值最高' },
  { k: 'value-asc', l: '价值最低' },
  { k: 'year', l: '年代最近' },
  { k: 'rarity', l: '产量最少' }
];

export default function LegendList({ isSuper }: { isSuper: boolean }) {
  const sp = useSearchParams();
  const data: Array<Classic | Supercar> = isSuper ? supercars : classics;

  const [country, setCountry] = useState(sp.get('country') || '');
  const [era, setEra] = useState(sp.get('era') || '');
  const [energy, setEnergy] = useState(sp.get('energy') || '');
  const [sort, setSort] = useState(sp.get('sort') || (isSuper ? 'accel' : 'value-desc'));

  const hero = isSuper ? getSuper('s1')! : getClassic('c2')!;
  const countries = uniq(data.map((x) => x.country));
  const energies = uniq(supercars.map((x) => x.energy));
  const sorts = isSuper ? SUPER_SORTS : CLASSIC_SORTS;

  const list = useMemo(() => {
    const filtered = data.filter((x) => {
      if (country && x.country !== country) return false;
      if (!isSuper && era && (x as Classic).era !== era) return false;
      if (isSuper && energy && (x as Supercar).energy !== energy) return false;
      return true;
    });

    const sorters: Record<string, (a: Classic | Supercar, b: Classic | Supercar) => number> = {
      accel: (a, b) => (a as Supercar).accel - (b as Supercar).accel,
      power: (a, b) => (b as Supercar).power - (a as Supercar).power,
      'price-asc': (a, b) => (a as Supercar).price - (b as Supercar).price,
      'price-desc': (a, b) => (b as Supercar).price - (a as Supercar).price,
      'value-desc': (a, b) => (b as Classic).valueUsd - (a as Classic).valueUsd,
      'value-asc': (a, b) => (a as Classic).valueUsd - (b as Classic).valueUsd,
      year: (a, b) => b.year - a.year,
      rarity: (a, b) => (a as Classic).produced - (b as Classic).produced
    };
    return filtered.sort(sorters[sort] || sorters.year);
  }, [country, era, energy, sort, data, isSuper]);

  const reset = () => {
    setCountry('');
    setEra('');
    setEnergy('');
    setSort(isSuper ? 'accel' : 'value-desc');
  };

  const rank = [...supercars].sort((a, b) => a.accel - b.accel).slice(0, 6);

  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <div className={`legend-hero${isSuper ? ' hero-super' : ''}`}>
            <div className="eyebrow">
              {isSuper ? 'HYPERCAR INDEX · 0-100 KM/H' : 'CLASSIC ARCHIVE · 1930 — 1970'}
            </div>
            <h1>{isSuper ? '全球超跑 · 性能天梯' : '全球古董车 · 典藏展厅'}</h1>
            <p>
              {isSuper
                ? '14 台当代 hypercar，从自然吸气 V12 到四电机纯电，用数据看清性能金字塔的顶端。'
                : '14 台改写汽车史的传奇车型，从战前手工铝制车身到 1960 年代的赛道神话。'}
            </p>
            <div className="stats">
              {isSuper ? (
                <>
                  <div>
                    <b>{data.length}</b>
                    <span>收录车型</span>
                  </div>
                  <div>
                    <b>1.97s</b>
                    <span>最快零百加速</span>
                  </div>
                  <div>
                    <b>480km/h</b>
                    <span>理论最高极速</span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <b>{data.length}</b>
                    <span>典藏名车</span>
                  </div>
                  <div>
                    <b>1938</b>
                    <span>最早年份</span>
                  </div>
                  <div>
                    <b>7000 万美元</b>
                    <span>最高拍卖参考价</span>
                  </div>
                </>
              )}
            </div>
            <div className="hero-art">
              <CarArt body={hero.body} />
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{isSuper ? '性能天梯' : '典藏展厅'}</h2>
              <div className="sub">共 {list.length} 台藏品</div>
            </div>
            <span style={{ fontSize: 12, color: '#9aa1ac' }}>
              {isSuper ? '数据为厂商公布值，实测因路况而异' : '价格为公开资料整理的拍卖参考值'}
            </span>
          </div>

          <div className="filter-bar">
            <div className="filter-group">
              <span className="lbl">产地</span>
              <span>
                <button className={`chip${!country ? ' on' : ''}`} onClick={() => setCountry('')}>
                  全部
                </button>
                {countries.map((c) => (
                  <button key={c} className={`chip${country === c ? ' on' : ''}`} onClick={() => setCountry(c)}>
                    {c}
                  </button>
                ))}
              </span>
            </div>

            <div className="filter-group">
              <span className="lbl">{isSuper ? '动力' : '年代'}</span>
              <span>
                <button
                  className={`chip${!(isSuper ? energy : era) ? ' on' : ''}`}
                  onClick={() => (isSuper ? setEnergy('') : setEra(''))}
                >
                  {isSuper ? '全部动力' : '全部年代'}
                </button>
                {(isSuper ? energies : classicEras).map((v) => (
                  <button
                    key={v}
                    className={`chip${(isSuper ? energy : era) === v ? ' on' : ''}`}
                    onClick={() => (isSuper ? setEnergy(v) : setEra(v))}
                  >
                    {v}
                  </button>
                ))}
              </span>
            </div>

            <div className="filter-group">
              <span className="lbl">排序</span>
              <span className="sorts">
                {sorts.map((s) => (
                  <button key={s.k} className={`sort-btn${sort === s.k ? ' on' : ''}`} onClick={() => setSort(s.k)}>
                    {s.l}
                  </button>
                ))}
              </span>
            </div>

            <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={reset}>
              重置筛选
            </button>
          </div>

          <div className="legend-grid">
            {list.length ? (
              list.map((x) => <LegendCard item={x} isSuper={isSuper} key={x.id} />)
            ) : (
              <div className="empty" style={{ gridColumn: '1/-1' }}>
                <b>没有符合条件的藏品</b>
                <p>换个产地或年代试试</p>
              </div>
            )}
          </div>

          {isSuper && (
            <>
              <div className="section-head" style={{ margin: '36px 0 14px' }}>
                <div>
                  <h2 style={{ fontSize: 20 }}>零百加速 TOP 6</h2>
                  <div className="sub">以官方 0-100km/h 成绩排序</div>
                </div>
              </div>
              <div className="panel" style={{ marginBottom: 0 }}>
                <div style={{ overflowX: 'auto' }}>
                  <table className="rank-table">
                    <thead>
                      <tr>
                        <th>排名</th>
                        <th>车型</th>
                        <th>零百加速</th>
                        <th>最大功率</th>
                        <th>极速</th>
                        <th>动力</th>
                        <th>参考价</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rank.map((x, i) => (
                        <tr key={x.id}>
                          <td className="pos">{i + 1}</td>
                          <td className="nm">
                            <Link href={`/legends/super/${x.id}`}>{x.name}</Link>
                            <i>
                              {x.maker} · {x.year}
                            </i>
                          </td>
                          <td className="best">{x.accel.toFixed(2)} s</td>
                          <td>{x.power} hp</td>
                          <td>{x.top} km/h</td>
                          <td>{x.energy}</td>
                          <td>{priceText(x.price)} 万</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <div className="legend-note" style={{ margin: '24px 0 0' }}>
            {isSuper
              ? '本榜单为演示项目：功率、加速、极速与参考价均为示例数据，仅用于产品演示；实际性能请以厂商官方公布及专业媒体实测为准。'
              : '本展厅为演示项目：车型年份、产量与拍卖价格依据公开资料整理为示例数据，可能与实际成交情况存在差异；古董车交易请以专业鉴定与完整历史档案为准。'}
          </div>
        </div>
      </section>
    </main>
  );
}
