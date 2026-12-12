import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import UsedCard from '@/components/UsedCard';
import UsedGallery from '@/components/UsedGallery';
import UsedInquiryForm from '@/components/UsedInquiryForm';
import { getModel, getUsed, usedCars } from '@/lib/data';
import { money, priceText, specsFor } from '@/lib/utils';

interface Params {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return usedCars.map((u) => ({ id: u.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const u = getUsed(id);
  if (!u) return { title: '车源不存在' };
  return {
    title: `${u.title} 二手车`,
    description: `${u.title}，${u.year} 年上牌，${u.mileage.toFixed(1)} 万公里，${u.city}，售价 ${money(u.price)}。`
  };
}

const CONDITION: Record<string, { scores: number[]; descs: string[] }> = {
  准新车: { scores: [9.5, 9.6, 9.5], descs: ['原厂漆面为主，无明显剐蹭', '内饰接近新车状态', '三电 / 动力系统状态良好'] },
  精品: { scores: [9.0, 8.8, 9.1], descs: ['少量补漆，无结构性损伤', '内饰整洁，正常磨损', '发动机与变速箱工况良好'] },
  良好: { scores: [8.2, 8.0, 8.4], descs: ['有使用痕迹，局部补漆', '内饰有正常磨损', '机械状态正常，支持第三方检测'] }
};

export default async function UsedDetailPage({ params }: Params) {
  const { id } = await params;
  const u = getUsed(id);
  if (!u) notFound();

  const m = getModel(u.modelId)!;
  const sp = specsFor(m);
  const save = Math.round((1 - u.price / u.newPrice) * 100);
  const c = CONDITION[u.grade] || CONDITION['精品'];

  const rows: [string, string][] = [
    ['车型', m.full],
    ['级别', m.level],
    ['能源类型', m.energy],
    ['车身尺寸', sp.size],
    ['轴距', `${sp.wheelbase} mm`],
    ['综合能耗', sp.consume],
    ['质保', sp.warranty]
  ];

  let similar = usedCars.filter(
    (x) => x.id !== u.id && (getModel(x.modelId)!.brand === m.brand || Math.abs(x.price - u.price) < 4)
  );
  if (similar.length < 4) similar = usedCars.filter((x) => x.id !== u.id);
  similar = similar.slice(0, 4);

  return (
    <>
      <section className="detail-top">
        <div className="wrap">
          <div className="used-detail-grid">
            <UsedGallery color={m.color} body={m.body} />

            <div className="detail-info">
              <div className="crumbs">
                <Link href="/">首页</Link>
                <span>/</span>
                <Link href="/used">二手车</Link>
                <span>/</span>
                <span>车源详情</span>
              </div>
              <h1 style={{ fontSize: 26 }}>{u.title}</h1>
              <div className="detail-sub">
                <span className="pill" style={{ background: '#eaf8f1', color: '#0a8f5b' }}>
                  {(u.certified ? '官方认证 · ' : '') + u.grade}
                </span>
              </div>
              <div className="detail-sub">
                <span>{u.year} 年上牌</span>
                <span>{u.mileage.toFixed(1)} 万公里</span>
                <span>{u.city}</span>
              </div>

              <div className="price-box" style={{ marginTop: 16 }}>
                <div className="big">
                  {priceText(u.price)}
                  <small>万</small>
                </div>
                <div className="note">
                  新车指导价 {money(u.newPrice)} · <b style={{ color: '#0a8f5b' }}>较新车省 {save}%</b>
                </div>
                <div style={{ marginTop: 12, fontSize: 12, color: 'var(--ink-3)' }}>{u.dealer}</div>
                <div className="acts" style={{ marginTop: 14 }}>
                  <a className="btn btn-primary" href="#udForm">
                    预约看车
                  </a>
                  <button className="btn btn-ghost" type="button" disabled title="演示站点不提供真实电话">
                    查看电话
                  </button>
                </div>
              </div>

              <div className="used-facts" style={{ marginTop: 16 }}>
                {[
                  [`${u.year} 年`, '上牌时间'],
                  [`${u.mileage.toFixed(1)} 万公里`, '行驶里程'],
                  [u.city, '车辆所在地'],
                  [u.certified ? '官方认证' : '支持检测', '车源类型']
                ].map(([v, l]) => (
                  <div key={l}>
                    <b>{v}</b>
                    <span>{l}</span>
                  </div>
                ))}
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
                <h3>车况报告</h3>
                <span style={{ fontSize: 12, color: '#9aa1ac' }}>演示数据 · 非真实检测报告</span>
              </div>
              <div className="panel-body">
                <div className="condition-grid">
                  {['外观', '内饰', '机械'].map((n, i) => (
                    <div className="condition-item" key={n}>
                      <b>
                        {n} {c.scores[i].toFixed(1)}
                      </b>
                      <div className="bar">
                        <i style={{ width: `${c.scores[i] * 10}%` }} />
                      </div>
                      <span>{c.descs[i]}</span>
                    </div>
                  ))}
                </div>
                <div className="legend-note" style={{ marginTop: 16 }}>
                  车况评级为示例数据。实际购车前建议进行第三方检测，并核验维保记录、出险记录与车辆权属。
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h3>车辆基本信息</h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="spec-table">
                  <tbody>
                    {rows.map(([k, v]) => (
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
            <UsedInquiryForm />
            <div className="panel" style={{ padding: '16px 18px' }}>
              <h3 style={{ fontSize: 15, marginBottom: 8 }}>购车提示</h3>
              <p style={{ fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.8 }}>
                核实车辆产权与抵押情况；对比新车指导价与当前市场价；注意新能源车型的三电质保是否随车转移。
              </p>
            </div>
          </aside>
        </div>

        <div className="section-head" style={{ margin: '8px 0 16px' }}>
          <div>
            <h2 style={{ fontSize: 20 }}>相似车源</h2>
            <div className="sub">同品牌或相近价格的在售车源</div>
          </div>
          <Link className="more" href="/used">
            全部车源 →
          </Link>
        </div>
        <div className="used-grid">
          {similar.map((x) => (
            <UsedCard car={x} key={x.id} />
          ))}
        </div>
      </main>
    </>
  );
}

export const dynamicParams = false;
