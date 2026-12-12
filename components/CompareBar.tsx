'use client';

import { useState } from 'react';
import { models, getModel, getBrand } from '@/lib/data';
import { useCompare } from '@/lib/stores';
import { money, specsFor } from '@/lib/utils';

/* =========================================================
   对比浮条 + 参数对比弹窗
   ========================================================= */

const ROWS: [string, (id: string) => string][] = [
  ['指导价', (id) => `${money(getModel(id)!.priceMin)} - ${money(getModel(id)!.priceMax)}`],
  ['级别', (id) => getModel(id)!.level],
  ['能源类型', (id) => getModel(id)!.energy],
  ['用户评分', (id) => `${getModel(id)!.score.toFixed(1)} 分`],
  ['月销量', (id) => `${getModel(id)!.sales.toLocaleString()} 辆`],
  ['车身尺寸', (id) => specsFor(getModel(id)!).size],
  ['轴距', (id) => `${specsFor(getModel(id)!).wheelbase} mm`],
  ['座位数', (id) => `${specsFor(getModel(id)!).seats} 座`],
  ['零百加速', (id) => `${specsFor(getModel(id)!).accel} s`],
  ['综合能耗', (id) => specsFor(getModel(id)!).consume]
];

export default function CompareBar() {
  const { cmp, clear, remove } = useCompare();
  const [open, setOpen] = useState(false);
  const ready = cmp.length >= 2;

  return (
    <>
      <div className={`compare-bar${cmp.length > 0 ? ' show' : ''}`}>
        <div className="compare-slots">
          {[0, 1, 2].map((i) => {
            const m = getModel(cmp[i]);
            return m ? (
              <div className="slot filled" key={i}>
                <b>{m.name}</b>
                <button data-rm={m.id} aria-label="移除" onClick={() => remove(m.id)}>
                  ×
                </button>
              </div>
            ) : (
              <div className="slot" key={i}>
                添加车型 {i + 1}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 8, flex: 'none' }}>
          <button
            className="btn btn-primary btn-sm"
            disabled={!ready}
            style={{ opacity: ready ? 1 : 0.45, cursor: ready ? 'pointer' : 'not-allowed' }}
            onClick={() => ready && setOpen(true)}
          >
            开始对比
          </button>
          <button className="btn btn-ghost btn-sm" onClick={clear}>
            清空
          </button>
        </div>
      </div>

      <div
        className={`modal-mask${open ? ' show' : ''}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        <div className="modal">
          <div className="modal-head">
            <h3>车型参数对比</h3>
            <button onClick={() => setOpen(false)} aria-label="关闭">
              ×
            </button>
          </div>
          <div className="modal-body" style={{ overflow: 'auto' }}>
            <table className="cmp-table">
              <thead>
                <tr>
                  <th>对比项</th>
                  {cmp.map((id) => {
                    const m = getModel(id);
                    return m ? (
                      <th className="cmp-head" key={id}>
                        {m.name}
                        <i>{getBrand(m.brand).name}</i>
                      </th>
                    ) : null;
                  })}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, fn]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    {cmp.map((id) => (
                      <td key={id}>{fn(id)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ fontSize: 11, color: '#9aa1ac', marginTop: 12 }}>
              * 参数为示例数据，实际以厂商公布配置为准。共 {models.length} 款在售车型可参与对比。
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
