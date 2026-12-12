'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import CarArt from '@/components/CarArt';
import CarCard from '@/components/CarCard';
import UsedCard from '@/components/UsedCard';
import { brandModels, brands, getBrand, getClassic, getModel, getSuper, models, priceBands, reviews, news, usedCars } from '@/lib/data';
import { coverStyle, priceText, stars, wan } from '@/lib/utils';

const SLIDES = [
  {
    tag: 'BLUEPRINT SERIES · 全球机械档案',
    title: ['机械的黄金年代', '永不落幕'],
    desc: '从战前铝制车身到限量 hypercar，读懂汽车工业最璀璨的那一页。技术档案与修复记录，都在这里。',
    href: '/classic',
    cta: '进入典藏馆',
    art: 'coupe' as const,
    cls: '',
    mark: '1938',
    meta: [
      ['14', '典藏古董车'],
      ['1938', '最早年份'],
      ['$7000万', '拍卖参考价']
    ]
  },
  {
    tag: 'HYPERCAR · 超跑天梯',
    title: ['速度的形状', '由工程师书写'],
    desc: '限量 hypercar 的性能档案与零百加速天梯，把马力、重量与空气动力学拆开讲清楚。',
    href: '/supercar',
    cta: '查看超跑榜',
    art: 'coupe' as const,
    cls: 's2',
    mark: 'V12',
    meta: [
      ['1.8s', '最快零百'],
      ['1280', '最大功率 hp'],
      ['14', '在榜车型']
    ]
  },
  {
    tag: 'TECH COMMUNITY · 发烧友聚集地',
    title: ['把热爱变成', '可以讨论的知识'],
    desc: '发动机、底盘、材料与修复工艺。和全球跑车与古董车技术发烧友，把每一处细节聊透。',
    href: '/community',
    cta: '进入技术社区',
    art: 'coupe' as const,
    cls: 's4',
    mark: 'TECH',
    meta: [
      ['16', '技术话题'],
      ['10', '专题档案'],
      ['20+', '活跃研究者']
    ]
  },
  {
    tag: 'CERTIFIED · 二手车精选',
    title: ['好车不该', '被里程定义'],
    desc: '车况报告、较新车折扣与官方认证车源，让每一次接手都有据可依。',
    href: '/used',
    cta: '挑选二手车',
    art: 'suv' as const,
    cls: 's3',
    mark: 'USED',
    meta: [
      ['18', '在售车源'],
      ['13', '官方认证'],
      ['9.5', '最高车况分']
    ]
  }
];

const HOT_TABS = [
  { key: '', label: '全部' },
  { key: '轿车', label: '轿车' },
  { key: 'SUV', label: 'SUV' },
  { key: 'MPV', label: 'MPV' },
  { key: '新能源', label: '新能源' }
];

export default function HomePage() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pick, setPick] = useState({ price: 0, level: '', energy: '' });
  const [hotFilter, setHotFilter] = useState('');

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % SLIDES.length), 5200);
    return () => clearInterval(t);
  }, [paused]);

  const bands = priceBands.slice(0, 5);
  const top5 = [...models].sort((a, b) => b.sales - a.sales).slice(0, 5);
  const hotCars = models
    .filter((m) => {
      if (!hotFilter) return true;
      if (hotFilter === '新能源') return ['纯电', '插混', '增程'].includes(m.energy);
      return m.level === hotFilter;
    })
    .sort((a, b) => b.hot - a.hot)
    .slice(0, 8);

  const evs = models
    .filter((m) => ['纯电', '插混', '增程'].includes(m.energy))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 6);

  const n0 = news[0];
  const c2 = getClassic('c2')!;
  const s1 = getSuper('s1')!;

  const findHref = () => {
    const p = priceBands[pick.price];
    const qs: string[] = [];
    if (p) qs.push(`min=${p.min}&max=${p.max}&band=${encodeURIComponent(p.label)}`);
    if (pick.level) qs.push(`level=${encodeURIComponent(pick.level)}`);
    if (pick.energy) qs.push(`energy=${encodeURIComponent(pick.energy)}`);
    return '/cars' + (qs.length ? `?${qs.join('&')}` : '');
  };

  return (
    <main>
      {/* Hero */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div className="slider" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
              {SLIDES.map((s, i) => (
                <div
                  className={`slide ${s.cls}${i === idx ? ' active' : ''}`}
                  data-i={i}
                  data-mark={s.mark}
                  key={s.mark}
                >
                  <span className="s-tag">{s.tag}</span>
                  <h1>
                    {s.title[0]}
                    <br />
                    {s.title[1]}
                  </h1>
                  <p>{s.desc}</p>
                  <div className="s-meta">
                    {s.meta.map(([v, l]) => (
                      <div key={l}>
                        <b>{v}</b>
                        <span>{l}</span>
                      </div>
                    ))}
                  </div>
                  <div className="s-cta">
                    <Link className="btn btn-primary" href={s.href}>
                      {s.cta}
                    </Link>
                    <Link className="btn btn-line" href="/cars">
                      在售车型库
                    </Link>
                  </div>
                  <div className="slide-art">
                    <CarArt body={s.art} />
                  </div>
                </div>
              ))}
              <div className="slider-dots">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.mark}
                    className={i === idx ? 'on' : ''}
                    aria-label={`第 ${i + 1} 张`}
                    onClick={() => setIdx(i)}
                  />
                ))}
              </div>
            </div>

            <aside className="hero-side">
              <div className="find-car card">
                <h3>快速找车</h3>
                <div className="find-row">
                  <div className="lbl">预算</div>
                  <div className="chip-group">
                    {bands.map((p, i) => (
                      <button
                        key={p.label}
                        className={`chip${pick.price === i ? ' on' : ''}`}
                        onClick={() => setPick({ ...pick, price: i })}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="find-row">
                  <div className="lbl">车型</div>
                  <div className="chip-group">
                    {['不限', '轿车', 'SUV', 'MPV'].map((l, i) => (
                      <button
                        key={l}
                        className={`chip${(i === 0 ? '' : l) === pick.level ? ' on' : ''}`}
                        onClick={() => setPick({ ...pick, level: i === 0 ? '' : l })}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="find-row">
                  <div className="lbl">能源</div>
                  <div className="chip-group">
                    {['不限', '纯电', '插混', '增程', '燃油'].map((e, i) => (
                      <button
                        key={e}
                        className={`chip${(i === 0 ? '' : e) === pick.energy ? ' on' : ''}`}
                        onClick={() => setPick({ ...pick, energy: i === 0 ? '' : e })}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
                <Link className="btn btn-primary btn-block" href={findHref()}>
                  开始找车
                </Link>
              </div>

              <div className="rank-card card">
                <h3>
                  销量排行榜{' '}
                  <Link href="/cars?sort=sales">更多 →</Link>
                </h3>
                <div>
                  {top5.map((m, i) => (
                    <Link className="rank-item" href={`/cars/${m.id}`} key={m.id}>
                      <span className="rank-no">{i + 1}</span>
                      <span className="rank-name">
                        {m.name}
                        <em>{getBrand(m.brand).name}</em>
                      </span>
                      <span className="rank-price">{priceText(m.priceMin)}万</span>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 品牌馆 */}
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>品牌馆</h2>
              <div className="sub">按品牌浏览在售车型，共收录 {brands.length} 个主流品牌</div>
            </div>
            <Link className="more" href="/cars">
              全部品牌 →
            </Link>
          </div>
          <div className="brand-wall">
            {brands.slice(0, 12).map((b) => (
              <Link className="brand-cell" href={`/cars?brand=${b.id}`} key={b.id}>
                <span className="brand-badge" style={{ background: b.color }}>
                  {b.initial}
                </span>
                <span>
                  <b>{b.name}</b>
                  <span>
                    {b.country} · {brandModels(b.id).length} 款在售
                  </span>
                </span>
                <span className="arrow">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 全球典藏 */}
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>全球典藏</h2>
              <div className="sub">从战前经典到限量 hypercar，读懂汽车工业最璀璨的那一页</div>
            </div>
            <Link className="more" href="/supercar">
              超跑天梯榜 →
            </Link>
          </div>

          <div className="discovery-grid">
            <Link className="discovery-card classic" href="/classic">
              <span className="tag">FIG.01 · CLASSIC ARCHIVE</span>
              <h3>全球古董车典藏</h3>
              <p>14 台传奇名车，跨越 1930 至 1970 年代。看拍卖天价背后的机械与美学。</p>
              <span className="btn">进入古董车展厅 →</span>
              <span className="art">
                <CarArt body={c2.body} />
              </span>
            </Link>
            <Link className="discovery-card supercar" href="/supercar">
              <span className="tag">FIG.02 · HYPERCAR INDEX</span>
              <h3>全球超跑天梯榜</h3>
              <p>从 911 GT3 RS 到 Chiron，按加速、功率与价格三维排序对比。</p>
              <span className="btn">查看性能天梯 →</span>
              <span className="art">
                <CarArt body={s1.body} />
              </span>
            </Link>
          </div>

          <Link className="comm-banner" href="/community">
            <span className="comm-banner-icon">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 11.5a8.4 8.4 0 01-9 8.4 9 9 0 01-3.5-.7L3 21l1.8-4.5A8.4 8.4 0 013.6 11.5 8.4 8.4 0 0112 3.1a8.4 8.4 0 019 8.4z" />
                <path d="M8 11h8M8 14h5" />
              </svg>
            </span>
            <span className="comm-banner-text">
              <b>技术社区 · 全球跑车与古董车发烧友聚集地</b>
              <span>发动机、底盘、材料与修复工艺，和同好一起把每一处细节聊透</span>
            </span>
            <em>进入社区 →</em>
          </Link>
        </div>
      </section>

      {/* 热门车型 */}
      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>热门车型</h2>
              <div className="sub">基于近 30 天用户浏览与询价热度综合排序</div>
            </div>
            <div className="tabs">
              {HOT_TABS.map((t) => (
                <button
                  key={t.key}
                  className={`tab${hotFilter === t.key ? ' on' : ''}`}
                  onClick={() => setHotFilter(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="car-grid">
            {hotCars.map((m) => (
              <CarCard model={m} key={m.id} />
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 26 }}>
            <Link className="btn btn-ghost" href="/cars" style={{ height: 42, padding: '0 28px' }}>
              查看全部 {models.length} 款车型 →
            </Link>
          </div>
        </div>
      </section>

      {/* 新能源专区 */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="ev-band">
            <div>
              <h2>新能源专区</h2>
              <p>
                纯电、插混、增程一站对比。看续航、看补能、看真实能耗，帮你判断哪种动力形式更适合自己的用车场景。
              </p>
              <div className="ev-stats">
                <div>
                  <b>58.3%</b>
                  <span>11 月新能源渗透率</span>
                </div>
                <div>
                  <b>132万</b>
                  <span>新能源月零售量</span>
                </div>
                <div>
                  <b>30+</b>
                  <span>在售新能源车型</span>
                </div>
              </div>
              <Link className="btn btn-primary" href="/cars?energy=纯电" style={{ marginTop: 22 }}>
                进入新能源车型库
              </Link>
            </div>
            <div className="ev-list">
              {evs.map((m, i) => (
                <Link className="ev-item" href={`/cars/${m.id}`} key={m.id}>
                  <span className="rank-no">{i + 1}</span>
                  <span className="nm">
                    {m.name}
                    <i>
                      {m.energy} · {m.level}
                    </i>
                  </span>
                  <span className="pr">{priceText(m.priceMin)}万</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 资讯 */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>最新资讯</h2>
              <div className="sub">行业数据、新车上市、购车导购与用车知识</div>
            </div>
            <Link className="more" href="/news">
              全部资讯 →
            </Link>
          </div>
          <div className="news-layout">
            <Link className="news-hero" href={`/news/${n0.id}`} style={coverStyle(n0.cover)}>
              <span className="cat">{n0.cat}</span>
              <h3>{n0.title}</h3>
              <p>{n0.summary}</p>
              <div className="meta">
                {n0.date} · {n0.author} · {wan(n0.read)} 万阅读
              </div>
            </Link>
            <div className="news-list">
              {news.slice(1, 5).map((n) => (
                <Link className="news-row" href={`/news/${n.id}`} key={n.id}>
                  <div className="txt">
                    <h4>{n.title}</h4>
                    <div className="meta">
                      <span>{n.cat}</span>
                      <span>{n.date}</span>
                      <span>{wan(n.read)} 万阅读</span>
                    </div>
                  </div>
                  <div className="thumb" style={coverStyle(n.cover)}>
                    {n.cat}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 口碑 */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>真实口碑</h2>
              <div className="sub">来自车主的提车、用车与踩坑记录</div>
            </div>
            <Link className="more" href="/cars?sort=score">
              按口碑评分选车 →
            </Link>
          </div>
          <div className="review-grid">
            {reviews.slice(0, 3).map((r) => {
              const m = getModel(r.model);
              return (
                <article className="review-card card" key={r.user + r.title}>
                  <div className="review-top">
                    <span className="avatar" style={{ background: r.avatar }}>
                      {r.user.slice(0, 1)}
                    </span>
                    <div>
                      <b>{r.user}</b>
                      <span>{r.date}</span>
                    </div>
                    <div className="stars" style={{ marginLeft: 'auto' }}>
                      {stars(r.score)}
                    </div>
                  </div>
                  <h4>{r.title}</h4>
                  <p>{r.content}</p>
                  <div className="review-foot">
                    <Link className="m" href={`/cars/${m?.id ?? ''}`}>
                      {m?.full} →
                    </Link>
                    <span>{r.likes} 人觉得有用</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 二手车精选 */}
      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>二手车精选</h2>
              <div className="sub">官方认证车源，车况透明，支持第三方检测</div>
            </div>
            <Link className="more" href="/used">
              全部车源 →
            </Link>
          </div>
          <div className="used-preview">
            {usedCars.slice(0, 4).map((u) => (
              <UsedCard car={u} key={u.id} />
            ))}
          </div>
        </div>
      </section>

      {/* 工具 */}
      <section className="section" id="tools">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>购车工具</h2>
              <div className="sub">把预算算清楚，再做决定</div>
            </div>
            <Link className="more" href="/tools">
              全部工具 →
            </Link>
          </div>
          <div className="tool-grid">
            <div className="tool-card">
              <div className="tool-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="4" y="3" width="16" height="18" rx="2" />
                  <path d="M8 7h8M8 12h3M8 16h3M15 12v5" />
                </svg>
              </div>
              <h4>二手车估值</h4>
              <p>按车龄、里程与车况估算成交价</p>
              <Link className="go" href="/tools?tab=value">
                开始估值 →
              </Link>
            </div>
            <div className="tool-card">
              <div className="tool-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 17l5-5 4 3 6-7" />
                  <path d="M15 8h4v4" />
                </svg>
              </div>
              <h4>车贷计算器</h4>
              <p>首付、月供与总利息一次算清</p>
              <Link className="go" href="/tools?tab=loan">
                开始计算 →
              </Link>
            </div>
            <div className="tool-card">
              <div className="tool-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 3v18M6 7h12M6 17h12" />
                  <circle cx="6" cy="7" r="2" />
                  <circle cx="18" cy="17" r="2" />
                </svg>
              </div>
              <h4>VIN 解析</h4>
              <p>17 位车架号查厂商与出厂年份</p>
              <Link className="go" href="/tools?tab=vin">
                立即解析 →
              </Link>
            </div>
            <div className="tool-card">
              <div className="tool-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
              </div>
              <h4>保值率排行</h4>
              <p>三年保值率 TOP12，换车少亏钱</p>
              <Link className="go" href="/tools?tab=retention">
                查看排行 →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
