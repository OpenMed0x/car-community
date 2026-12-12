'use client';

import { useFavorites } from '@/lib/stores';
import { toast } from '@/lib/toast';

export default function LegendActions({ id, isSuper }: { id: string; isSuper: boolean }) {
  const { isFav, toggle } = useFavorites();
  const fav = isFav(id);

  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
      <button
        className="btn btn-primary"
        onClick={() => toast(isSuper ? '演示站点：询价通道尚未接入' : '演示站点：拍卖咨询服务尚未接入')}
      >
        咨询报价 / 拍卖
      </button>
      <button
        className="btn btn-ghost"
        onClick={() => {
          const added = toggle(id);
          toast(added ? '已加入关注' : '已取消关注');
        }}
      >
        {fav ? '已关注' : '加入关注'}
      </button>
    </div>
  );
}
