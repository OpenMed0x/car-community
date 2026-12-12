import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CarArt from '@/components/CarArt';
import CarActions from '@/components/CarActions';
import CarGallery from '@/components/CarGallery';
import InquiryForm from '@/components/InquiryForm';
import StickyBar from '@/components/StickyBar';
import { getBrand, getModel, models, reviews, trimNames } from '@/lib/data';
import { mediaStyle, money, priceText, specsFor, stars } from '@/lib/utils';

interface Params {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const m = getModel(id);
  if (!m) return { title: '车型不存在' };
  return {
    title: `${m.full} 报价_参数配置_口碑`,
    description: `${m.full} 指导价 ${money(m.priceMin)} - ${money(m.priceMax)}，查看在售版本、核心参数、车主口碑与同级竞品。`
  };
}

const DIMS: [string, number][] = [
  ['空间', 4.6],
  ['动力', 4.5],
  ['油耗/能耗', 4.4],
  ['内饰', 4.3],
  ['性价比', 4.6]
];

export default async function CarDetailPage({ params }: Params) {
  const { id } = await params;
  const m = getModel(id);
  if (!m) notFound();

  const b = getBrand(m.brand);
  const s = specsFor(m);

  const dimRows = DIMS.map(([label, base]) => {
    const v = Math.min(5, base + (m.score - 4.5) * 0.6);
    return { label, v };
  });

  const trims = trimNames.map((t, i) => ({
    name: `${m.year} 款 ${t.suffix}`,
    price: Math.min(m.priceMax, m.priceMin + t.diff),
    drive: t.drive,
    power: t.power,
    range: m.energy === '纯电' ? `${480 + i * 90} km` : m.energy === '燃油' ? '—' : `${110 + i * 40} km（纯电）`
  }));

  const specs: [string, string][] = [
    ['厂商', `${b.name}（${b.country}）`],
    ['级别', m.level],
    ['能源类型', m.energy],
    ['上市时间', `${m.year} 年`],
    ['长×宽×高', s.size],
    ['轴距', `${s.wheelbase} mm`],
    ['座位数', `${s.seats} 座`],
    ['整备质量', s.weight],
    ['行李厢容积', s.trunk],
    ['0-100km/h 加速', `${s.accel} s`],
    ['综合能耗', s.consume],
    ['纯电续航', s.range],
    ['充电', s.charge],
    ['质保', s.warranty],
    ['驱动方式', '前置前驱 / 四驱可选']
  ];

  let rs = reviews.filter((r) => r.model === m.id);
  if (!rs.length) rs = reviews.slice(0, 2);

  const rivals = models
    .filter((x) => x.id !== m.id && (x.level === m.level || Math.abs(x.priceMin - m.priceMin) < 8))
    .sort((a, c) => Math.abs(a.priceMin - m.priceMin) - Math.abs(c.priceMin - m.priceMin))
    .slice(0, 4);

  return (
    <>
      <section className="detail-top">
        <div className="wrap">
          <div className="detail-grid">
            <CarGallery color={m.color} body={m.body} badge={`${m.year} 款 · ${m.energy} · ${m.level}`} />

            <div className="detail-info">
              <h1>
                {m.name}
                <span className="en">
                  {b.name} · {m.year} 款
                </span>
              </h1>
              <div className="detail-sub">
                {[m.level, m.energy, '在售', `月销 ${m.sales.toLocaleString()} 辆`].map((t) => (
                  <span className="pill" key={t}>
                    {t}
                  </span>
                ))}
                {m.tags.map((t) => (
                  <span className="pill" style={{ background: '#fff2f0', color: '#d81e06' }} key={t}>
                    {t}
                  </span>
                ))}
              </div>

              <div className="price-box">
                <div className="big">
                  {priceText(m.priceMin)}
                  <small>万起</small>
                </div>
                <div className="note">
                  官方指导价 {money(m.priceMin)} - {money(m.priceMax)} · 经销商报价以当地为准
                </div>
                <CarActions model={m} />
              </div>

              <div className="score-row">
                <div className="score-big" style={{ textAlign: 'center' }}>
                  <b>{m.score.toFixed(1)}</b>
                  <span>用户口碑评分</span>
                </div>
                <div className="score-bars">
                  {dimRows.map((d) => (
                    <div className="score-line" key={d.label}>
                      <span>{d.label}</span>
                      <span className="bar">
                        <i style={{ width: `${(d.v / 5) * 100}%` }} />
                      </span>
                      <em>{d.v.toFixed(1)}</em>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="wrap">
        <div className="detail-body">
          <div>
            <section className="panel">
              <div className="panel-head">
                <h3>
                  在售车型<span>共 {trims.length} 个配置</span>
                </h3>
                <span style={{ fontSize: 12, color: '#9aa1ac' }}>价格以当地经销商为准</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="trim-table">
                  <thead>
                    <tr>
                      <th>车型</th>
                      <th>指导价</th>
                      <th>驱动形式</th>
                      <th>最大功率</th>
                      <th>纯电续航</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trims.map((t) => (
                      <tr key={t.name}>
                        <td className="trim-name">{t.name}</td>
                        <td className="price">{money(t.price)}</td>
                        <td>{t.drive}</td>
                        <td>{t.power}</td>
                        <td>{t.range}</td>
                        <td>
                          <Link className="btn btn-ghost btn-sm" href="#inquiry">
                            询底价
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>
                  参数配置<span>核心参数</span>
                </h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="spec-table">
                  <tbody>
                    {specs.map(([k, v]) => (
                      <tr key={k}>
                        <th>{k}</th>
                        <td>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>
                  车主口碑<span>共 {rs.length + 126} 条真实评价</span>
                </h3>
                <span style={{ fontSize: 12, color: '#d81e06' }}>我要写口碑 →</span>
              </div>
              <div className="panel-body">
                <div className="rate-summary">
                  <div className="big" style={{ textAlign: 'center' }}>
                    <b style={{ fontFamily: 'var(--num)', fontSize: 40 }}>{m.score.toFixed(1)}</b>
                    <div style={{ fontSize: 11, color: '#9aa1ac' }}>综合评分</div>
                  </div>
                  <div className="rate-dims">
                    {dimRows.map((d) => (
                      <div className="score-line" key={d.label}>
                        <span>{d.label}</span>
                        <span className="bar">
                          <i style={{ width: `${(d.v / 5) * 100}%` }} />
                        </span>
                        <em>{d.v.toFixed(1)}</em>
                      </div>
                    ))}
                  </div>
                </div>

                {rs.map((r) => (
                  <div className="review-item" key={r.user + r.title}>
                    <div className="top">
                      <span className="avatar" style={{ background: r.avatar, width: 30, height: 30, fontSize: 11 }}>
                        {r.user.slice(0, 1)}
                      </span>
                      <div>
                        <b style={{ fontSize: 13 }}>{r.user}</b>
                        <span style={{ display: 'block', fontSize: 11, color: '#9aa1ac' }}>{r.date}</span>
                      </div>
                      <span className="stars">{stars(r.score)}</span>
                    </div>
                    <h5>{r.title}</h5>
                    <p>{r.content}</p>
                    <div className="foot">
                      {r.tags.map((t) => (
                        <span className="chip" key={t}>
                          {t}
                        </span>
                      ))}
                      <span style={{ marginLeft: 'auto' }}>{r.likes} 人觉得有用</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside>
            <div className="side-card">
              <InquiryForm />

              <div className="panel">
                <div className="panel-head">
                  <h3 style={{ fontSize: 15 }}>同级竞品</h3>
                  <Link href="/cars" style={{ fontSize: 12, color: '#9aa1ac' }}>
                    更多 →
                  </Link>
                </div>
                <div className="panel-body" style={{ padding: '6px 18px' }}>
                  {rivals.map((x) => (
                    <Link className="rival-item" href={`/cars/${x.id}`} key={x.id}>
                      <span className="rival-thumb" style={mediaStyle(x.color, 150)}>
                        <CarArt body={x.body} />
                      </span>
                      <span className="nm">
                        {x.name}
                        <i>
                          {getBrand(x.brand).name} · {x.level}
                        </i>
                      </span>
                      <span className="pr">{priceText(x.priceMin)}万</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <StickyBar id={m.id} name={m.full} price={`${priceText(m.priceMin)} 万起`} />
    </>
  );
}
