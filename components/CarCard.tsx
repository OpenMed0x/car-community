'use client';

import Link from 'next/link';
import CarArt from './CarArt';
import type { Model } from '@/lib/data';
import { getBrand } from '@/lib/data';
import { useCompare, useFavorites } from '@/lib/stores';
import { mediaStyle, money, priceText } from '@/lib/utils';
import { toast } from '@/lib/toast';

interface Props {
  model: Model;
  listView?: boolean;
}

export default function CarCard({ model: m, listView }: Props) {
  const brand = getBrand(m.brand);
  const { isFav, toggle } = useFavorites();
  const { cmp, toggle: toggleCmp } = useCompare();
  const fav = isFav(m.id);
  const inCmp = cmp.includes(m.id);

  return (
    <article className={`car-card${listView ? ' list' : ''}`}>
      <div className="car-media-wrap">
        <Link className="car-media" href={`/cars/${m.id}`} style={mediaStyle(m.color, 150)}>
          <span className="glow" />
          {m.hot >= 96 && <span className="tag-hot">热门</span>}
          <span className="tag-energy">{m.energy}</span>
          <CarArt body={m.body} />
        </Link>
        <button
          className={`fav${fav ? ' on' : ''}`}
          title={fav ? '取消关注' : '关注'}
          aria-label="关注"
          onClick={() => {
            const added = toggle(m.id);
            toast(added ? '已加入我的关注' : '已取消关注');
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z" />
          </svg>
        </button>
      </div>

      <div className="body">
        <Link href={`/cars/${m.id}`}>
          <h3 className="car-title">
            {m.name}
            <em>{brand.name}</em>
          </h3>
        </Link>
        <div className="car-tags">
          {m.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="car-bot">
          <div className="car-price">
            {priceText(m.priceMin)}
            <small>万起</small>
            <span className="ori">顶配 {money(m.priceMax)}</span>
          </div>
          <div className="car-score">
            <b>
              {m.score.toFixed(1)}
              <i>分</i>
            </b>
            {m.sales.toLocaleString()} 辆/月
          </div>
        </div>
        <div className="row-acts">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const r = toggleCmp(m.id);
              if (r === 'full') toast('最多同时对比 3 款车型');
              else toast(r === 'added' ? '已加入对比' : '已移出对比');
            }}
          >
            {inCmp ? '已加对比' : '加入对比'}
          </button>
          <Link className="btn btn-primary btn-sm" href={`/cars/${m.id}`}>
            查看报价
          </Link>
        </div>
      </div>
    </article>
  );
}
