import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import LegendActions from '@/components/LegendActions';
import LegendCard from '@/components/LegendCard';
import LegendGallery from '@/components/LegendGallery';
import { classics, getClassic, getSuper, supercars } from '@/lib/data';
import type { Classic, Supercar } from '@/lib/data';
import { priceText } from '@/lib/utils';

type LegendType = 'classic' | 'super';

interface Params {
  params: Promise<{ type: string; id: string }>;
}

function pick(type: LegendType | string, id: string): Classic | Supercar | undefined {
  return type === 'super' ? getSuper(id) : getClassic(id);
}

export function generateStaticParams() {
  return [
    ...classics.map((c) => ({ type: 'classic', id: c.id })),
    ...supercars.map((s) => ({ type: 'super', id: s.id }))
  ];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { type, id } = await params;
  const x = pick(type, id);
  if (!x) return { title: '藏品不存在' };
  return {
    title: `${x.name} · ${type === 'super' ? '全球超跑' : '全球古董车'}`,
    description: `${x.year} 年 ${x.brand} ${x.name}：车型故事、核心参数与收藏参考价。`
  };
}

export default async function LegendDetailPage({ params }: Params) {
  const { type, id } = await params;
  const isSuper = type === 'super';
  const x = pick(type, id);
  if (!x) notFound();

  const c = x as Classic;
  const s = x as Supercar;
  const pool: Array<Classic | Supercar> = isSuper ? supercars : classics;

  const price = isSuper ? (
    <>
      {priceText(s.price)}
      <small>万元人民币</small>
    </>
  ) : (
    <>
      {c.valueUsd.toLocaleString()}
      <small>万美元</small>
    </>
  );

  const specGrid = isSuper
    ? [
        [s.power, '最大功率 hp'],
        [s.accel.toFixed(2), '零百加速 s'],
        [s.top, '极速 km/h'],
        [s.limited ? s.limited.toLocaleString() : '不限', '限量台数'],
        [s.year, '发布年份']
      ]
    : [
        [c.year, '生产年份'],
        [c.engine, '发动机'],
        [c.power, '最大功率'],
        [c.produced.toLocaleString(), '总产量'],
        [c.valueUsd.toLocaleString(), '参考价 万美元']
      ];

  const specRows: [string, string][] = isSuper
    ? [
        ['品牌', s.maker],
        ['产地', s.country],
        ['发布年份', `${s.year} 年`],
        ['动力形式', s.energy],
        ['最大功率', `${s.power} hp`],
        ['0-100km/h', `${s.accel.toFixed(2)} s`],
        ['最高车速', `${s.top} km/h`],
        ['限量数量', s.limited ? `${s.limited.toLocaleString()} 台` : '不限量']
      ]
    : [
        ['品牌', c.maker],
        ['产地', c.country],
        ['生产年份', `${c.year} 年`],
        ['年代', c.era],
        ['发动机', c.engine],
        ['最大功率', c.power],
        ['总产量', `${c.produced.toLocaleString()} 台`],
        ['拍卖参考价', `${c.valueUsd.toLocaleString()} 万美元`]
      ];

  const opening =
    c.story ||
    s.story ||
    `${x.maker} 于 ${x.year} 年推出 ${x.name}，以${x.tags.join('、')}为核心标签，` +
      (s.limited ? `全球限量 ${s.limited.toLocaleString()} 台，` : '') +
      '是品牌技术实力与工程美学的集中体现。';

  const second = isSuper
    ? `这台车代表了 ${s.maker} 在 ${s.year} 年的技术顶峰：${s.tags.join('、')}。在 hypercar 的世界里，参数只是门票，真正决定价值的往往是限量数量、品牌传承与赛道成绩。`
    : `在古董车市场，车辆的历史档案、原始零件完整度与赛事履历，往往比行驶里程更能决定最终成交价。这台 ${c.year} 年的 ${c.maker} 正是这类收藏级藏品。`;

  let similar = pool.filter(
    (y) => y.id !== x.id && (y.country === x.country || (y as Classic).era === (c as Classic).era)
  );
  if (similar.length < 3) similar = pool.filter((y) => y.id !== x.id).slice(0, 3);
  similar = similar.slice(0, 3);

  return (
    <>
      <section className="legend-detail-top">
        <div className="wrap">
          <div className="legend-detail-grid">
            <LegendGallery color={x.color} body={x.body} />

            <div className={`legend-info${isSuper ? ' big-super' : ''}`}>
              <div className="crumbs">
                <Link href="/">首页</Link>
                <span>/</span>
                <Link href={isSuper ? '/supercar' : '/classic'}>{isSuper ? '超跑天梯榜' : '典藏展厅'}</Link>
              </div>
              <h1>{x.name}</h1>
              <div className="sub">
                <span>{x.maker}</span>
                <span>{x.year} 年</span>
                <span>{x.country}</span>
                {x.tags.map((t) => (
                  <span className="pill" style={{ background: '#fff2f0', color: '#d81e06' }} key={t}>
                    {t}
                  </span>
                ))}
              </div>
              <div className="big-price">{price}</div>
              <div className="price-note">
                {isSuper
                  ? '国内参考价 · 实际成交价因选装与市场波动差异较大'
                  : '公开拍卖 / 私人交易参考价 · 实际价格视车况与历史档案而定'}
              </div>
              <div className="legend-spec-grid">
                {specGrid.map(([v, l]) => (
                  <div key={String(l)}>
                    <b>{String(v)}</b>
                    <span>{String(l)}</span>
                  </div>
                ))}
              </div>
              <LegendActions id={x.id} isSuper={isSuper} />
            </div>
          </div>
        </div>
      </section>

      <main className="wrap">
        <div className="legend-body">
          <div>
            <section className="panel">
              <div className="panel-head">
                <h3>车型故事</h3>
                <span style={{ fontSize: 12, color: '#9aa1ac' }}>HERITAGE</span>
              </div>
              <div className="panel-body story-text">
                <p>{opening}</p>
                <p>{second}</p>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>核心参数</h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="spec-table">
                  <tbody>
                    {specRows.map(([k, v]) => (
                      <tr key={k}>
                        <th>{k}</th>
                        <td>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside>
            <div className="panel side-card" style={{ padding: 18 }}>
              <h3 style={{ fontSize: 15, marginBottom: 10 }}>收藏提示</h3>
              <p style={{ fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.8 }}>
                古董车与限量超跑的价值高度依赖历史档案、原始零件、事故记录与赛事履历。购买前建议委托专业机构进行车况鉴定，并核实车辆身份与所有权文件。
              </p>
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: '1px solid var(--line-2)',
                  fontSize: 12,
                  color: 'var(--ink-4)'
                }}
              >
                本站为演示项目，以上价格为示例数据，不构成交易建议。
              </div>
            </div>
          </aside>
        </div>

        <div className="section-head" style={{ margin: '8px 0 16px' }}>
          <div>
            <h2 style={{ fontSize: 20 }}>同类藏品</h2>
            <div className="sub">看看同一年代 / 产地的其他经典</div>
          </div>
        </div>
        <div className="legend-grid">
          {similar.map((y) => (
            <LegendCard item={y} isSuper={isSuper} key={y.id} />
          ))}
        </div>
      </main>
    </>
  );
}

export const dynamicParams = false;
