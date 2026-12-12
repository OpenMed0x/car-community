import Link from 'next/link';
import CarArt from './CarArt';
import type { UsedCar } from '@/lib/data';
import { getModel, models } from '@/lib/data';
import { mediaStyle, priceText } from '@/lib/utils';

export default function UsedCard({ car: u }: { car: UsedCar }) {
  const m = getModel(u.modelId) || models[0];
  const save = Math.max(1, Math.round((1 - u.price / u.newPrice) * 100));

  return (
    <article className="used-card">
      <Link className="media" href={`/used/${u.id}`} style={mediaStyle(m.color, 150)}>
        <span className="grade">{u.grade}</span>
        <span className="cert">{u.certified ? '官方认证' : '支持检测'}</span>
        <CarArt body={m.body} />
      </Link>
      <div className="info">
        <Link href={`/used/${u.id}`}>
          <h3>{u.title}</h3>
        </Link>
        <div className="meta">
          <span>{u.year} 年</span>
          <span className="i">|</span>
          <span>{u.mileage.toFixed(1)} 万公里</span>
          <span className="i">|</span>
          <span>{u.city}</span>
        </div>
        <div className="badges">
          {u.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="deal">
          <div>
            <div className="price">
              {priceText(u.price)}
              <small>万</small>
            </div>
            <div className="dealer">{u.dealer}</div>
          </div>
          <span className="save">较新车省 {save}%</span>
        </div>
      </div>
    </article>
  );
}
