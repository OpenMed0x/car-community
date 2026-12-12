'use client';

import Link from 'next/link';
import CarArt from './CarArt';
import type { Classic, Supercar } from '@/lib/data';
import { mediaStyle, priceText } from '@/lib/utils';

interface Props {
  item: Classic | Supercar;
  isSuper: boolean;
}

export default function LegendCard({ item: x, isSuper }: Props) {
  const href = `/legends/${isSuper ? 'super' : 'classic'}/${x.id}`;
  const s = x as Supercar;
  const c = x as Classic;

  return (
    <article className={`legend-card${isSuper ? ' super' : ''}`}>
      <Link className="media" href={href} style={mediaStyle(x.color, 150)}>
        <span className="era">{isSuper ? `${x.year} 年` : c.era}</span>
        <span className="origin">{x.country}</span>
        <CarArt body={x.body} />
      </Link>

      <div className="body">
        <span className="maker">{x.brand}</span>
        <Link href={href}>
          <h3>{x.name}</h3>
        </Link>

        <div className="kv">
          {isSuper ? (
            <>
              <span>
                {s.power} <em>hp</em>
              </span>
              <span>
                {s.accel.toFixed(1)} <em>s</em>
              </span>
              <span>
                {s.top} <em>km/h</em>
              </span>
            </>
          ) : (
            <>
              <span>
                {x.year} <em>年</em>
              </span>
              <span>{c.engine}</span>
              <span>
                {c.produced} <em>台</em>
              </span>
            </>
          )}
        </div>

        <div className="tags">
          {x.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <div className="foot">
          {isSuper ? (
            <div className="price">
              {priceText(s.price)}
              <small>万元</small>
              <span>国内参考价</span>
            </div>
          ) : (
            <div className="price">
              {c.valueUsd.toLocaleString()}
              <small>万美元</small>
              <span>拍卖参考价</span>
            </div>
          )}
          <Link className="go" href={href}>
            查看详情 →
          </Link>
        </div>
      </div>
    </article>
  );
}
