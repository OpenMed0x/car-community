/* =========================================================
   购车计算：估值 / 车贷 / VIN / 保值率
   - 纯函数、无 DOM 依赖，工具页与 AI 助手共用同一套口径
   ========================================================= */

import { getBrand, getModel, models, usedCars, usedGrades, type Model, type UsedCar } from '@/lib/data';
import { clamp, money } from '@/lib/utils';

export const NOW_YEAR = new Date().getFullYear();
export const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '重庆', '其他城市'];

/* ---------- 折旧模型系数 ---------- */
const BRAND_F: Record<string, number> = {
  porsche: 1.07,
  toyota: 1.06,
  honda: 1.05,
  benz: 1.02,
  bmw: 1.01,
  audi: 0.99,
  tesla: 0.98,
  byd: 0.96,
  vw: 0.97,
  nissan: 0.95,
  gwm: 0.93,
  aito: 0.92,
  li: 0.92,
  geely: 0.92,
  changan: 0.92,
  nio: 0.9,
  xpeng: 0.9,
  wuling: 0.9
};

export const brandFactor = (id: string) => BRAND_F[id] || 1;
export const energyFactor = (e: string) => (e === '纯电' ? 0.94 : e === '插混' ? 0.98 : 1);
export const gradeFactor = (g: string) => (g === '准新车' ? 1.07 : g === '良好' ? 0.9 : 1);
export const cityFactor = (c: string) => (['北京', '上海', '广州', '深圳'].includes(c) ? 1.02 : 1);
export const ageFactor = (age: number) => Math.max(0.32, 0.88 - 0.088 * age);

export { usedGrades };

/* ---------- VIN ---------- */
const VIN_W = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
const VIN_V: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4,
  N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9
};
const VIN_YEARS = 'ABCDEFGHJKLMNPRSTVWXY123456789';
export const WMI: Record<string, string> = {
  LSV: '上汽大众', LFV: '一汽-大众', LS5: '上汽通用', LZW: '上汽通用五菱',
  LHG: '广汽本田', LHQ: '东风本田', LFM: '一汽丰田', LVG: '广汽丰田',
  LBV: '华晨宝马', LE4: '北京奔驰', LGW: '长城汽车', L6T: '吉利汽车',
  LGB: '东风日产', LNP: '奇瑞汽车', LJ8: '江淮汽车',
  '1HG': '本田（北美）', '5YJ': '特斯拉', WAU: '奥迪', WBA: '宝马',
  WDB: '梅赛德斯-奔驰', WP1: '保时捷', WVW: '大众（德国）',
  ZFF: '法拉利', ZHW: '兰博基尼', SAL: '路虎'
};

export function vinCheck(v: string): string | null {
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const c = v.charAt(i);
    const val = c >= '0' && c <= '9' ? Number(c) : VIN_V[c];
    if (val === undefined) return null;
    sum += val * VIN_W[i];
  }
  const m = sum % 11;
  return m === 10 ? 'X' : String(m);
}

export function vinYear(code: string): number | null {
  const i = VIN_YEARS.indexOf(code);
  if (i < 0) return null;
  let y = 2010 + i;
  while (y > NOW_YEAR + 1) y -= 30;
  return y;
}

export interface VinResult {
  ok: boolean;
  expect: string;
  value: string;
  maker: string;
  year: number | null;
  plant: string;
  serial: string;
}

/** 解析 VIN；格式不合法时返回 error 文案 */
export function parseVin(input: string): { result: VinResult } | { error: string } {
  const v = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (v.length !== 17) return { error: '车架号需为 17 位字母或数字' };
  if (/[IOQ]/.test(v)) return { error: '车架号不能包含字母 I、O、Q' };
  const expect = vinCheck(v);
  if (expect === null) return { error: '车架号包含无效字符' };
  return {
    result: {
      ok: v.charAt(8) === expect,
      expect,
      value: v,
      maker: WMI[v.slice(0, 3)] || '未收录 · 需查询官方 WMI 库',
      year: vinYear(v.charAt(9)),
      plant: v.charAt(10),
      serial: v.slice(11)
    }
  };
}

/* ---------- 保值率 ---------- */
export function retentionRate(m: Model): number {
  let base = ageFactor(3) * brandFactor(m.brand) * energyFactor(m.energy) * (m.level === 'SUV' ? 1.02 : 1);
  const vals: number[] = [];
  usedCars.forEach((u) => {
    if (u.modelId !== m.id) return;
    const a = NOW_YEAR - u.year;
    if (a < 2 || a > 5) return;
    const yearly = Math.pow(clamp(u.price / u.newPrice, 0.2, 1.2), 1 / a);
    vals.push(Math.pow(yearly, 3));
  });
  if (vals.length) {
    const avg = vals.reduce((s, x) => s + x, 0) / vals.length;
    base = base * 0.7 + clamp(avg, 0.3, 0.9) * 0.3;
  }
  return clamp(base, 0.3, 0.9);
}

export interface RetentionItem {
  id: string;
  name: string;
  full: string;
  brandId: string;
  brandName: string;
  rate: number;
}

export function retentionRank(limit = 12): RetentionItem[] {
  return models
    .map((m) => ({ m, rate: retentionRate(m) }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, limit)
    .map((x) => ({
      id: x.m.id,
      name: x.m.name,
      full: x.m.full,
      brandId: x.m.brand,
      brandName: getBrand(x.m.brand)?.name || x.m.brand,
      rate: x.rate
    }));
}

/* ---------- 估值 ---------- */
export interface ValResult {
  mid: number;
  low: number;
  high: number;
  full: string;
  lines: [string, number, string][];
  near: UsedCar[];
}

export function estimateValue(input: {
  modelId: string;
  year: number;
  mileage: number;
  grade?: string;
  city?: string;
}): ValResult | null {
  const m = getModel(input.modelId);
  if (!m) return null;
  const mile = Number(input.mileage);
  if (!Number.isFinite(mile) || mile < 0 || mile > 30) return null;
  const grade = usedGrades.includes(input.grade || '') ? (input.grade as string) : '精品';
  const city = CITIES.includes(input.city || '') ? (input.city as string) : '北京';

  const age = Math.max(0, NOW_YEAR - Number(input.year));
  const af = ageFactor(age);
  const mf = clamp(1 - (mile - age * 1.5) * 0.018, 0.72, 1.12);
  const gf = gradeFactor(grade);
  const bf = brandFactor(m.brand);
  const cf = cityFactor(city);
  const mid = m.priceMin * af * mf * gf * bf * cf;

  const near: UsedCar[] = usedCars.filter((u) => u.modelId === m.id);
  usedCars.forEach((u) => {
    if (near.length >= 3 || u.modelId === m.id || near.includes(u)) return;
    if (getModel(u.modelId)!.brand === m.brand && Math.abs(u.price - mid) / mid <= 0.4) near.push(u);
  });
  usedCars.forEach((u) => {
    if (near.length >= 3 || near.includes(u) || Math.abs(u.price - mid) > 3) return;
    near.push(u);
  });

  return {
    mid,
    low: mid * 0.94,
    high: mid * 1.06,
    full: m.full,
    lines: [
      ['新车指导价', 100, money(m.priceMin)],
      [`车龄 ${age} 年`, af * 100, `${(af * 100).toFixed(0)}%`],
      [`里程 ${mile} 万公里`, mf * 100, `${(mf * 100).toFixed(0)}%`],
      [`车况 ${grade}`, gf * 100, `${(gf * 100).toFixed(0)}%`],
      ['品牌系数', bf * 100, `${(bf * 100).toFixed(0)}%`],
      ['城市系数', cf * 100, `${(cf * 100).toFixed(0)}%`]
    ],
    near: (near.length ? near : usedCars.slice(0, 3)).slice(0, 3)
  };
}

/* ---------- 车贷 ---------- */
export interface LoanRow {
  i: number;
  principal: number;
  interest: number;
  pay: number;
  remain: number;
}

export interface LoanResult {
  method: 'equal' | 'principal';
  firstPay: number;
  decrement: number;
  price: number;
  down: number;
  P: number;
  n: number;
  rate: number;
  totalInterest: number;
  rows: LoanRow[];
}

export function calcLoan(input: {
  price: number;
  downPct: number;
  rate: number;
  months: number;
  method?: 'equal' | 'principal';
}): LoanResult | null {
  const { price: p, downPct: d, rate: rt, months: n, method = 'equal' } = input;
  if (!Number.isFinite(p) || p <= 0) return null;
  if (!Number.isFinite(d) || d < 0 || d >= 100) return null;
  if (!Number.isFinite(rt) || rt < 0) return null;
  if (!Number.isFinite(n) || n <= 0 || n > 120) return null;

  const P = p * (1 - d / 100);
  if (P <= 0) return null;
  const r = rt / 100 / 12;
  const rows: LoanRow[] = [];
  let firstPay = 0;
  let decrement = 0;

  if (method === 'equal') {
    const fixedPay = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    let remain = P;
    for (let i = 1; i <= n; i++) {
      const interest = remain * r;
      const principal = i === n ? remain : fixedPay - interest;
      const pay = principal + interest;
      remain = Math.max(0, remain - principal);
      rows.push({ i, principal, interest, pay, remain });
    }
    firstPay = fixedPay;
  } else {
    const pp = P / n;
    decrement = pp * r;
    let remain = P;
    for (let j = 1; j <= n; j++) {
      const interest = remain * r;
      rows.push({ i: j, principal: pp, interest, pay: pp + interest, remain });
      remain = Math.max(0, remain - pp);
    }
    firstPay = rows[0].pay;
  }

  const totalInterest = rows.reduce((s, row) => s + row.interest, 0);
  return { method, firstPay, decrement, price: p, down: (p * d) / 100, P, n, rate: rt, totalInterest, rows };
}
