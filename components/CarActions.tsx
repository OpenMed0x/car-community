'use client';

import type { Model } from '@/lib/data';
import { useCompare, useFavorites } from '@/lib/stores';
import { toast } from '@/lib/toast';

export default function CarActions({ model }: { model: Model }) {
  const { isFav, toggle } = useFavorites();
  const { cmp, toggle: toggleCmp } = useCompare();
  const fav = isFav(model.id);

  const scrollToInquiry = () => {
    const el = document.getElementById('inquiry');
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
    setTimeout(() => document.getElementById('iqName')?.focus(), 400);
  };

  return (
    <div className="acts">
      <button className="btn btn-primary" onClick={scrollToInquiry}>
        获取底价
      </button>
      <button className="btn btn-ghost" onClick={() => toast(`已为你预约 ${model.name} 试驾（演示）`)}>
        预约试驾
      </button>
      <button
        className="btn btn-ghost"
        style={{ flex: '0 0 46px', padding: 0, color: fav ? '#d81e06' : undefined }}
        title={fav ? '取消关注' : '关注'}
        aria-label="关注"
        onClick={() => {
          const added = toggle(model.id);
          toast(added ? '已加入我的关注' : '已取消关注');
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
          <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z" />
        </svg>
      </button>
      <button
        className="btn btn-ghost"
        style={{ flex: '0 0 88px', padding: 0 }}
        onClick={() => {
          if (cmp.includes(model.id)) {
            toast('已在对比列表中');
            return;
          }
          const r = toggleCmp(model.id);
          toast(r === 'full' ? '最多同时对比 3 款车型' : '已加入对比，去车型库查看');
        }}
      >
        {cmp.includes(model.id) ? '已加对比' : '加入对比'}
      </button>
    </div>
  );
}
