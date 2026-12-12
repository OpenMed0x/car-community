import type { CSSProperties } from 'react';
import type { Model } from './data';

/** 调整十六进制颜色明度，p 为正则变亮、为负则变暗 */
export function shade(hex: string, p: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (p >= 0) {
    r += (255 - r) * p;
    g += (255 - g) * p;
    b += (255 - b) * p;
  } else {
    r *= 1 + p;
    g *= 1 + p;
    b *= 1 + p;
  }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

/** 价格文本：去掉多余的 0，例如 16.98 / 16.9 / 17 */
export function priceText(v: number): string {
  return (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

export function money(v: number): string {
  return priceText(v) + '万';
}

/** 1.9 万 这种阅读量写法 */
export function wan(v: number): string {
  return (v / 10000).toFixed(1);
}

export function stars(score: number): string {
  const full = Math.round(score);
  return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
}

export function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return h;
}

export interface SpecInfo {
  size: string;
  wheelbase: number;
  seats: number;
  accel: string;
  consume: string;
  weight: string;
  trunk: string;
  range: string;
  charge: string;
  warranty: string;
}

const BASE_BY_LEVEL: Record<string, [number, number, number, number, number]> = {
  轿车: [4880, 1860, 1470, 2870, 5],
  SUV: [4780, 1900, 1710, 2830, 5],
  MPV: [5150, 1970, 1830, 3050, 7],
  跑车: [4520, 1850, 1300, 2450, 4]
};

/** 按车型 ID 稳定生成示例参数，保证每次渲染一致 */
export function specsFor(m: Model): SpecInfo {
  const h = hash(m.id);
  const base = BASE_BY_LEVEL[m.level] || [4700, 1880, 1550, 2800, 5];
  const len = base[0] + (h % 90) - 40;
  const wid = base[1] + (h % 40) - 20;
  const hei = base[2] + (h % 50) - 20;
  const wb = base[3] + (h % 60) - 30;
  const seats = base[4];
  const ev = ['纯电', '插混', '增程', '混动'].includes(m.energy);
  const accel = (m.level === '跑车' ? 3.2 : m.energy === '纯电' ? 4.9 : 7.8) + (h % 20) / 10;

  const consume =
    m.energy === '纯电'
      ? `${11 + (h % 6)} kWh/100km`
      : m.energy === '插混' || m.energy === '增程'
        ? `${(4.2 + (h % 18) / 10).toFixed(1)} L/100km（亏电）`
        : m.energy === '混动'
          ? `${(5.1 + (h % 12) / 10).toFixed(1)} L/100km`
          : `${(6.8 + (h % 30) / 10).toFixed(1)} L/100km`;

  return {
    size: `${len}×${wid}×${hei} mm`,
    wheelbase: wb,
    seats,
    accel: accel.toFixed(1),
    consume,
    weight: `${1450 + (h % 520)} kg`,
    trunk: `${380 + (h % 220)} L`,
    range: ev ? `${450 + (h % 5) * 70} km` : '—',
    charge: ev ? (m.energy === '纯电' ? '快充 30 分钟 30%-80%' : '支持直流快充') : '—',
    warranty: '整车 3 年或 10 万公里'
  };
}

/** 十六进制转带透明度，用于把原色压成极淡的一层 */
function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/** 资讯 / 技术档案封面：数据里是高饱和渐变，这里压成深钢底 + 淡色相 + 图纸网格 */
export function coverStyle(cover: string, extra?: CSSProperties): CSSProperties {
  const hexes = cover.match(/#[0-9a-fA-F]{6}/g) || [];
  const a = hexes[0] || '#334155';
  const b = hexes[1] || a;
  return {
    backgroundColor: '#0b0e11',
    backgroundImage: [
      `radial-gradient(420px 240px at 78% 16%, ${alpha(a, 0.16)} 0%, transparent 72%)`,
      `linear-gradient(135deg, ${alpha(a, 0.10)} 0%, ${alpha(b, 0.06)} 62%, rgba(10, 12, 15, 0) 100%)`,
      'repeating-linear-gradient(0deg, transparent 0 15px, rgba(255,255,255,.022) 15px 16px)',
      'repeating-linear-gradient(90deg, transparent 0 15px, rgba(255,255,255,.022) 15px 16px)'
    ].join(','),
    ...extra
  };
}

/**
 * 车辆展示底：铸铁灰 + 极淡原色 + 图纸网格
 * 原色只留一点色相提示，不再压成高饱和渐变，避免与机械主题打架
 */
export function mediaStyle(color: string, deg = 150): CSSProperties {
  return {
    backgroundColor: '#0b0e12',
    backgroundImage: [
      `radial-gradient(circle at 50% 118%, ${alpha(color, 0.22)} 0%, transparent 58%)`,
      `linear-gradient(${deg}deg, ${alpha(color, 0.09)} 0%, rgba(10, 12, 15, 0) 58%)`,
      'repeating-linear-gradient(0deg, transparent 0 15px, rgba(255,255,255,.022) 15px 16px)',
      'repeating-linear-gradient(90deg, transparent 0 15px, rgba(255,255,255,.022) 15px 16px)'
    ].join(',')
  };
}

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

/** 人民币元，带千分位 */
export function yuan(v: number): string {
  return (v * 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

/** 稳定排序的小工具 */
export function sortBy<T>(list: T[], cmp: (a: T, b: T) => number): T[] {
  return list.slice().sort(cmp);
}

export function uniq<T>(arr: T[]): T[] {
  return arr.filter((v, i) => arr.indexOf(v) === i);
}
