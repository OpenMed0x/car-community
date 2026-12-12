'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { getModel, models, usedGrades } from '@/lib/data';
import { clamp, money, yuan } from '@/lib/utils';
import { toast } from '@/lib/toast';
import {
  CITIES,
  NOW_YEAR as NOW,
  calcLoan,
  estimateValue,
  parseVin,
  retentionRank,
  vinCheck,
  type LoanResult,
  type ValResult,
  type VinResult
} from '@/lib/calc';

export type ToolTab = 'value' | 'loan' | 'vin' | 'retention';

interface Prefill {
  model: string;
  year: string;
  mileage: string;
  grade: string;
  city: string;
}


export default function ToolsClient({ tab, prefill }: { tab: ToolTab; prefill: Prefill }) {
  const router = useRouter();
  const [active, setActive] = useState<ToolTab>(tab);

  /* ---------- 估值 ---------- */
  const [modelId, setModelId] = useState(getModel(prefill.model) ? prefill.model : 'han-dmi');
  const [year, setYear] = useState(String(clamp(Number(prefill.year) || NOW - 2, NOW - 10, NOW)));
  const [mileage, setMileage] = useState(prefill.mileage && Number(prefill.mileage) > 0 ? prefill.mileage : '3');
  const [grade, setGrade] = useState(usedGrades.includes(prefill.grade) ? prefill.grade : '精品');
  const [city, setCity] = useState(prefill.city || '北京');

  const valuation = useMemo<ValResult | null>(
    () => estimateValue({ modelId, year: Number(year), mileage: Number(mileage), grade, city }),
    [modelId, year, mileage, grade, city]
  );

  /* ---------- 车贷 ---------- */
  const [price, setPrice] = useState('20');
  const [down, setDown] = useState('30');
  const [rate, setRate] = useState('4.9');
  const [term, setTerm] = useState('36');
  const [method, setMethod] = useState<'equal' | 'principal'>('equal');
  const [expanded, setExpanded] = useState(false);
  const [loanInput, setLoanInput] = useState({ price: '20', down: '30', rate: '4.9', term: '36' });

  const loan = useMemo<LoanResult | null>(
    () =>
      calcLoan({
        price: Number(loanInput.price),
        downPct: Number(loanInput.down),
        rate: Number(loanInput.rate),
        months: Number(loanInput.term),
        method
      }),
    [loanInput, method]
  );

  /* ---------- VIN ---------- */
  const [vin, setVin] = useState('');
  const [vinResult, setVinResult] = useState<VinResult | null>(null);

  const runVin = () => {
    const parsed = parseVin(vin);
    if ('error' in parsed) {
      toast(parsed.error);
      return;
    }
    setVinResult(parsed.result);
  };

  /* ---------- 保值率 ---------- */
  const retList = useMemo(() => retentionRank(12), []);

  const years = Array.from({ length: 11 }, (_, i) => NOW - i);
  const LABELS = ['WMI', 'WMI', 'WMI', '车辆特征', '车辆特征', '车辆特征', '车辆特征', '车辆特征', '校验位', '年份码', '工厂码', '序列号', '序列号', '序列号', '序列号', '序列号', '序列号'];

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs">
            <Link href="/">首页</Link>
            <span>/</span>
            <span>购车工具</span>
          </div>
          <h1>购车工具箱</h1>
          <p className="page-sub">估值、贷款、VIN、保值率——买车之前先把账算清楚。</p>
        </div>
      </div>

      <main className="wrap tools-page">
        <div className="tool-tabs" role="tablist">
          {(
            [
              ['value', '二手车估值'],
              ['loan', '车贷计算器'],
              ['vin', 'VIN 解析'],
              ['retention', '保值率排行']
            ] as [ToolTab, string][]
          ).map(([k, label]) => (
            <button key={k} className={active === k ? 'on' : ''} role="tab" onClick={() => setActive(k)}>
              {label}
            </button>
          ))}
        </div>

        {/* ---------- 估值 ---------- */}
        <section className={`tool-panel${active !== 'value' ? ' hide' : ''}`}>
          <div className="tools-cols">
            <div className="panel tool-form-panel">
              <div className="panel-head">
                <h3>
                  车辆信息 <span>填写后点击开始估值</span>
                </h3>
              </div>
              <div className="panel-body">
                <div className="form-grid">
                  <label className="field field-wide">
                    <span>车型</span>
                    <select value={modelId} onChange={(e) => setModelId(e.target.value)}>
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>上牌年份</span>
                    <select value={year} onChange={(e) => setYear(e.target.value)}>
                      {years.map((y) => (
                        <option key={y} value={y}>
                          {y} 年
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>行驶里程（万公里）</span>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      step="0.1"
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>车况等级</span>
                    <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                      {usedGrades.map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>所在城市</span>
                    <select value={city} onChange={(e) => setCity(e.target.value)}>
                      {CITIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <button
                  className="btn btn-primary btn-block calc-btn"
                  onClick={() => {
                    if (!valuation) {
                      toast('行驶里程需在 0 到 30 万公里之间');
                      return;
                    }
                    toast(`已按当前条件估算：${valuation.mid.toFixed(1)} 万元`);
                  }}
                >
                  开始估值
                </button>
                <p className="field-hint">
                  估值基于示例车型指导价与折旧模型，仅供参考，实际成交价以检测报告与当地行情为准。
                </p>
              </div>
            </div>

            <div className="panel tool-result-panel">
              <div className="panel-head">
                <h3>估值结果</h3>
              </div>
              <div className="panel-body">
                {valuation ? (
                  <>
                    <div className="val-top">
                      <div>
                        <div className="lab" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                          预估成交价
                        </div>
                        <div className="val-price">
                          {valuation.mid.toFixed(1)}
                          <small>万元</small>
                        </div>
                      </div>
                      <div className="val-range">
                        合理区间 <b>{valuation.low.toFixed(1)} ~ {valuation.high.toFixed(1)} 万</b>
                      </div>
                    </div>
                    <div className="val-title" style={{ marginTop: 16 }}>
                      {valuation.full}
                    </div>
                    <div className="val-lines">
                      {valuation.lines.map(([label, pct, val]) => (
                        <div className="val-line" key={label}>
                          <span>{label}</span>
                          <span className="bar">
                            <i style={{ width: `${clamp(pct, 0, 100)}%` }} />
                          </span>
                          <em>{val}</em>
                        </div>
                      ))}
                    </div>
                    <div className="val-note">
                      估值按新车指导价逐年折旧，并按里程、车况、品牌与城市修正；不含事故、改装与稀有配置溢价。
                    </div>
                  </>
                ) : (
                  <div className="result-empty">
                    <p>行驶里程需在 0 到 30 万公里之间</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {valuation && (
            <div className="panel">
              <div className="panel-head">
                <h3>
                  在售相近车源 <span>与估值区间对照</span>
                </h3>
              </div>
              <div className="panel-body">
                <div className="val-compare">
                  {valuation.near.map((u) => {
                    const diff = Math.round(((u.price - valuation.mid) / valuation.mid) * 100);
                    return (
                      <Link className="val-cmp" href={`/used/${u.id}`} key={u.id}>
                        <h5>{u.title}</h5>
                        <div className="p">{money(u.price)}</div>
                        <div className="m">
                          {u.year} 年 · {u.mileage} 万公里 · {u.city}
                        </div>
                        <div className="diff">
                          较估值 {diff >= 0 ? '+' : ''}
                          {diff}%
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ---------- 车贷 ---------- */}
        <section className={`tool-panel${active !== 'loan' ? ' hide' : ''}`}>
          <div className="tools-cols">
            <div className="panel tool-form-panel">
              <div className="panel-head">
                <h3>
                  贷款方案 <span>输入参数，实时试算</span>
                </h3>
              </div>
              <div className="panel-body">
                <div className="form-grid">
                  <label className="field">
                    <span>车价（万元）</span>
                    <input type="number" min="1" max="2000" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
                  </label>
                  <label className="field">
                    <span>首付比例（%）</span>
                    <input type="number" min="0" max="100" step="1" value={down} onChange={(e) => setDown(e.target.value)} />
                  </label>
                  <label className="field">
                    <span>年利率（%）</span>
                    <input type="number" min="0" max="30" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
                  </label>
                  <label className="field">
                    <span>贷款期限</span>
                    <select value={term} onChange={(e) => setTerm(e.target.value)}>
                      <option value="12">12 期（1 年）</option>
                      <option value="24">24 期（2 年）</option>
                      <option value="36">36 期（3 年）</option>
                      <option value="48">48 期（4 年）</option>
                      <option value="60">60 期（5 年）</option>
                    </select>
                  </label>
                </div>
                <div className="field" style={{ marginBottom: 16 }}>
                  <span>还款方式</span>
                  <div className="chip-group">
                    <button className={`chip${method === 'equal' ? ' on' : ''}`} onClick={() => setMethod('equal')}>
                      等额本息
                    </button>
                    <button className={`chip${method === 'principal' ? ' on' : ''}`} onClick={() => setMethod('principal')}>
                      等额本金
                    </button>
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-block calc-btn"
                  onClick={() => {
                    if (!loan) {
                      toast('请检查车价、首付比例与年利率');
                      return;
                    }
                    setExpanded(false);
                    setLoanInput({ price, down, rate, term });
                  }}
                >
                  计算月供
                </button>
                <p className="field-hint">试算不含手续费、保险费与保证金，实际以金融机构合同为准。</p>
              </div>
            </div>

            <div className="panel tool-result-panel">
              <div className="panel-head">
                <h3>试算结果</h3>
              </div>
              <div className="panel-body">
                {loan ? (
                  <>
                    <div className="loan-hero">
                      <div>
                        <div className="lab">月供{loan.method === 'principal' ? '（首月）' : ''}</div>
                        <div className="big">
                          {yuan(loan.firstPay)}
                          <small> 元</small>
                        </div>
                        <div className="lab">
                          {loan.method === 'principal'
                            ? `每月递减约 ${yuan(loan.decrement)} 元`
                            : '每月还款金额固定'}
                        </div>
                      </div>
                      <div>
                        <div className="lab">贷款金额</div>
                        <div className="big" style={{ color: 'var(--ink)' }}>
                          {loan.P.toFixed(2)}
                          <small> 万元</small>
                        </div>
                        <div className="lab">
                          {loan.n} 期 · 年利率 {loan.rate.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                    <div className="loan-stats">
                      <div className="loan-stat">
                        <b>{loan.down.toFixed(2)} 万</b>
                        <span>首付金额</span>
                      </div>
                      <div className="loan-stat">
                        <b>{loan.totalInterest.toFixed(2)} 万</b>
                        <span>支付利息</span>
                      </div>
                      <div className="loan-stat">
                        <b>{(loan.price + loan.totalInterest).toFixed(2)} 万</b>
                        <span>总支出（含首付）</span>
                      </div>
                    </div>
                    <div className="loan-note">
                      试算不含手续费、保险费、保证金与提前还款费用，实际月供以贷款合同为准。
                    </div>
                  </>
                ) : (
                  <div className="result-empty">
                    <p>请填写正确的车价、首付比例与年利率</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {loan && (
            <div className="panel">
              <div className="panel-head">
                <h3>
                  还款计划 <span>共 {loan.n} 期 · {expanded ? '已展开全部' : '当前显示前 12 期'}</span>
                </h3>
              </div>
              <div className="panel-body">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>期数</th>
                        <th>本金</th>
                        <th>利息</th>
                        <th>月供</th>
                        <th>剩余本金</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(expanded ? loan.rows : loan.rows.slice(0, 12)).map((row) => (
                        <tr key={row.i}>
                          <td>{row.i}</td>
                          <td>{yuan(row.principal)}</td>
                          <td>{yuan(row.interest)}</td>
                          <td>{yuan(row.pay)}</td>
                          <td>{row.remain.toFixed(2)} 万</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {loan.n > 12 && (
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setExpanded(!expanded)}>
                    {expanded ? '收起' : '展开全部期数'}
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* ---------- VIN ---------- */}
        <section className={`tool-panel${active !== 'vin' ? ' hide' : ''}`}>
          <div className="tools-cols">
            <div className="panel tool-form-panel">
              <div className="panel-head">
                <h3>
                  车架号 <span>17 位车辆识别代号</span>
                </h3>
              </div>
              <div className="panel-body">
                <label className="field">
                  <span>输入 VIN</span>
                  <input
                    maxLength={17}
                    placeholder="例如：LSVAA4188M2000001"
                    autoComplete="off"
                    spellCheck={false}
                    value={vin}
                    onChange={(e) => setVin(e.target.value)}
                  />
                </label>
                <div className="vin-actions">
                  <button className="btn btn-primary" onClick={runVin}>
                    解析车架号
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      const base = 'LSVAA4188M2000001';
                      const filled = base.slice(0, 8) + vinCheck(base) + base.slice(9);
                      setVin(filled);
                      toast('已填入示例车架号，校验位已自动计算');
                    }}
                  >
                    填入示例
                  </button>
                </div>
                <p className="field-hint">VIN 不含字母 I、O、Q。校验位为第 9 位，本工具会先验证其正确性。</p>
                <div className="vin-note">
                  <b>说明</b>
                  <p>
                    解析结果为演示数据：WMI 厂商对照表仅收录常见品牌，年份按 30 年循环推算。真实车辆信息需以官方登记与行驶证为准。
                  </p>
                </div>
              </div>
            </div>

            <div className="panel tool-result-panel">
              <div className="panel-head">
                <h3>解析结果</h3>
              </div>
              <div className="panel-body">
                {vinResult ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                      <span className={`vin-status ${vinResult.ok ? 'ok' : 'bad'}`}>
                        {vinResult.ok ? '校验通过' : '校验位不正确'}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                        {vinResult.ok ? '第 9 位校验码与车架号一致' : `第 9 位应为 ${vinResult.expect}`}
                      </span>
                    </div>
                    <div className="vin-code">{vinResult.value}</div>
                    <div className="vin-summary">
                      <div className="vin-item">
                        <span>制造厂商（WMI）</span>
                        <b style={{ fontSize: 14 }}>{vinResult.maker}</b>
                      </div>
                      <div className="vin-item">
                        <span>车型年份（第 10 位 {vinResult.value.charAt(9)}）</span>
                        <b>{vinResult.year ? `${vinResult.year} 年` : '无法识别'}</b>
                      </div>
                      <div className="vin-item">
                        <span>装配工厂（第 11 位）</span>
                        <b>{vinResult.plant}</b>
                      </div>
                      <div className="vin-item">
                        <span>生产序列号</span>
                        <b>{vinResult.serial}</b>
                      </div>
                    </div>
                    <div className="val-note">
                      年份按 30 年循环规则推算，可能与实际出厂日期相差一年；厂商对照表仅覆盖常见品牌。
                    </div>
                  </>
                ) : (
                  <div className="result-empty">
                    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M7 10h3m4 0h3M7 14h10" />
                    </svg>
                    <p>输入 17 位车架号，查看厂商、年份与校验结果</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {vinResult && (
            <div className="panel">
              <div className="panel-head">
                <h3>逐位解读</h3>
              </div>
              <div className="panel-body">
                <div className="vin-cells">
                  {vinResult.value.split('').map((ch, i) => (
                    <div className={`vin-cell${i === 8 ? ' hl' : ''}`} key={i}>
                      <b>{ch}</b>
                      <span>
                        {i + 1} · {LABELS[i]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ---------- 保值率 ---------- */}
        <section className={`tool-panel${active !== 'retention' ? ' hide' : ''}`}>
          <div className="panel">
            <div className="panel-head">
              <h3>
                三年保值率排行 <span>基于示例指导价与在售车源校准</span>
              </h3>
            </div>
            <div className="panel-body">
              <p className="field-hint" style={{ marginBottom: 16 }}>
                保值率 = 三年后预估成交价 ÷ 新车指导价。点击车型可直接带入估值器。
              </p>
              <div className="ret-list">
                {retList.map((x, i) => (
                  <div
                    className="ret-row"
                    key={x.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => router.push(`/tools?tab=value&model=${x.id}&year=${NOW - 3}&mileage=4.5`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') router.push(`/tools?tab=value&model=${x.id}&year=${NOW - 3}&mileage=4.5`);
                    }}
                  >
                    <span className="ret-rank">{i + 1}</span>
                    <div className="ret-name">
                      {x.name}
                      <small>{x.brandName}</small>
                    </div>
                    <div className="ret-bar">
                      <i style={{ width: `${((x.rate / 0.9) * 100).toFixed(1)}%` }} />
                    </div>
                    <span className="ret-val">{(x.rate * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
