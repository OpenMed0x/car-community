'use client';

import { useEffect, useState } from 'react';
import { useFavorites } from '@/lib/stores';
import { toast } from '@/lib/toast';

interface Props {
  id: string;
  name: string;
  price: string;
}

export default function StickyBar({ id, name, price }: Props) {
  const [show, setShow] = useState(false);
  const { isFav, toggle } = useFavorites();
  const fav = isFav(id);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={`sticky-bar${show ? ' show' : ''}`}>
      <div className="wrap sticky-inner">
        <div className="info">
          <b>{name}</b>
          <span>{price}</span>
        </div>
        <div className="acts">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const added = toggle(id);
              toast(added ? '已加入我的关注' : '已取消关注');
            }}
          >
            {fav ? '已关注' : '关注'}
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              const el = document.getElementById('inquiry');
              if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
            }}
          >
            获取底价
          </button>
        </div>
      </div>
    </div>
  );
}
