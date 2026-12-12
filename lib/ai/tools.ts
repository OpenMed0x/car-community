/* =========================================================
   站内工具层：AI 助手与 MCP server 共用的唯一工具实现
   - 每个工具 = JSON Schema（给模型看）+ 执行器（复用站内数据与算法）
   - 输出 text 给模型读，data 给界面渲染卡片
   ========================================================= */

import {
  classics,
  getBrand,
  getClassic,
  getModel,
  getResearch,
  getSuper,
  getTopic,
  getUsed,
  models,
  researches,
  supercars,
  topics,
  usedCars,
  brands
} from '@/lib/data';
import { money, priceText, specsFor } from '@/lib/utils';
import {
  CITIES,
  NOW_YEAR,
  calcLoan,
  estimateValue,
  parseVin,
  retentionRank,
  usedGrades
} from '@/lib/calc';
import { addFact, searchFacts } from './memory';
import type { ToolSchema } from './ollama';

export interface ToolResult {
  ok: boolean;
  text: string;
  data?: unknown;
  ms?: number;
  /** 检索类工具"查了但没匹配项"时置 true：调用成功，但结果为空 */
  empty?: boolean;
  /** 命中进程内缓存时为 true（界面显示「缓存」，也用于观测命中率） */
  cached?: boolean;
}

export interface ToolDef {
  name: string;
  title: string;
  /** 何时该用这个工具——RSI 会优化这段提示 */
  useWhen: string;
  parameters: Record<string, unknown>;
  run: (args: Record<string, unknown>) => Promise<ToolResult> | ToolResult;
}

type Args = Record<string, unknown>;

const str = (a: Args, k: string, d = ''): string => (typeof a[k] === 'string' ? (a[k] as string).trim() : d);
const num = (a: Args, k: string, d = NaN): number => {
  const v = a[k];
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return d;
};
const list = (a: Args, k: string): string[] => {
  const v = a[k];
  if (Array.isArray(v)) return v.map((x) => String(x));
  if (typeof v === 'string' && v.trim()) return v.split(/[,，\s]+/).filter(Boolean);
  return [];
};

/** 品牌入参既可以是 id 也可以是中文名 */
function resolveBrand(input: string): string {
  if (!input) return '';
  const t = input.toLowerCase();
  const hit = brands.find((b) => b.id === t || b.name === input || b.initial.toLowerCase() === t);
  return hit ? hit.id : '';
}

const modelLine = (m: (typeof models)[number]) =>
  `${m.id} | ${m.full}（${m.name}）| ${money(m.priceMin)}-${money(m.priceMax)} | ${m.level}/${m.energy} | 评分 ${m.score.toFixed(1)} | 月销 ${m.sales}`;

const usedLine = (u: (typeof usedCars)[number]) =>
  `${u.id} | ${u.title} | ${u.year} 年/${u.mileage} 万公里 | ${priceText(u.price)} 万（新车 ${priceText(u.newPrice)} 万）| ${u.city} | ${u.grade}${u.certified ? ' · 认证' : ''}`;

const legendLine = (l: { id: string; name: string; era?: string; country: string; valueUsd?: number; price?: number; power?: string; accel?: number }) =>
  l.valueUsd
    ? `${l.id} | ${l.name} | ${l.era} · ${l.country} | 拍卖参考 ${(l.valueUsd / 10000).toFixed(0)} 万美元`
    : `${l.id} | ${l.name} | ${l.country} | ${l.power || ''} | ${l.accel ? `0-100 ${l.accel}s` : ''} | ${((l.price || 0) / 10000).toFixed(0)} 万美元`;

export const TOOLS: ToolDef[] = [
  {
    name: 'search_models',
    title: '检索在售车型',
    useWhen: '用户按品牌、级别、能源、价格区间找车，或只记得车型名字里的几个字时使用。返回车型 id 与指导价，后续详情/对比要用 id。',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: '关键词，可匹配车型名/品牌/标签，如「汉」「SUV」' },
        brand: { type: 'string', description: '品牌中文名或 id，如「比亚迪」或 byd' },
        level: { type: 'string', description: '级别，如 轿车 / SUV / MPV' },
        energy: { type: 'string', description: '能源类型，如 纯电 / 插混 / 燃油' },
        priceMin: { type: 'number', description: '价格下限（万元）' },
        priceMax: { type: 'number', description: '价格上限（万元）' },
        sort: { type: 'string', enum: ['sales', 'price', 'score'], description: '排序：销量/低价优先/评分' },
        limit: { type: 'number', description: '返回条数，默认 8' }
      }
    },
    run(a) {
      const q = str(a, 'q').toLowerCase();
      const brandId = resolveBrand(str(a, 'brand'));
      const level = str(a, 'level');
      const energy = str(a, 'energy');
      const pMin = num(a, 'priceMin', 0);
      const pMax = num(a, 'priceMax', Infinity);
      const limit = Math.min(Math.max(num(a, 'limit', 8) || 8, 1), 20);

      let rows = models.filter((m) => {
        if (brandId && m.brand !== brandId) return false;
        if (level && !m.level.includes(level)) return false;
        if (energy && !m.energy.includes(energy)) return false;
        if (m.priceMin > pMax || m.priceMax < pMin) return false;
        if (q) {
          const hay = `${m.full}${m.name}${getBrand(m.brand)?.name || ''}${m.tags.join('')}${m.level}${m.energy}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const sort = str(a, 'sort', 'sales');
      rows = rows.sort((x, y) =>
        sort === 'price' ? x.priceMin - y.priceMin : sort === 'score' ? y.score - x.score : y.sales - x.sales
      );

      if (!rows.length) {
        const all = models.map((m) => m.name).join('、');
        return {
          ok: true,
          empty: true,
          text: `没有符合条件的在售车型（条件：${[str(a, 'brand'), str(a, 'level'), str(a, 'energy'), q].filter(Boolean).join('/') || '未指定'}）。站内在售车型共 ${models.length} 款：${all}。请放宽条件或换个关键词再查。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
          data: { kind: 'models', items: [], empty: true, sample: models.slice(0, 8).map((m) => `${m.full}（${money(m.priceMin)} 起）`) }
        };
      }
      const top = rows.slice(0, limit);
      return {
        ok: true,
        text: `共 ${rows.length} 款符合条件，列出前 ${top.length} 款（格式：id | 车型 | 指导价 | 级别/能源 | 评分 | 月销）：\n${top.map(modelLine).join('\n')}`,
        data: { kind: 'models', items: top.map((m) => ({ id: m.id, name: m.full, price: money(m.priceMin), level: m.level, energy: m.energy })) }
      };
    }
  },

  {
    name: 'model_detail',
    title: '车型详情与参数',
    useWhen: '用户问某款车的具体参数（尺寸、轴距、加速、能耗、续航、保修）、口碑或版本价格时使用。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '车型 id（推荐，来自 search_models）' },
        name: { type: 'string', description: '车型名称，如「汉 DM-i」，没有 id 时用' }
      }
    },
    run(a) {
      const id = str(a, 'id');
      const name = str(a, 'name');
      let m = id ? getModel(id) : undefined;
      if (!m && name) {
        const key = name.toLowerCase();
        m = models.find((x) => x.full.includes(name) || x.name.toLowerCase() === key) || models.find((x) => `${x.full}${x.tags.join('')}`.toLowerCase().includes(key));
      }
      if (!m) return { ok: false, text: `没找到车型「${id || name}」，先用 search_models 确认 id。` };
      const s = specsFor(m);
      const brand = getBrand(m.brand);
      const trims = ['入门', '舒适', '豪华', '旗舰'].map((t, i) => {
        const price = m!.priceMin + ((m!.priceMax - m!.priceMin) * i) / 3;
        return `  ${t}版 ${priceText(price)} 万`;
      });
      const text = [
        `${m.full}（id ${m.id}，${brand?.name || m.brand}，${m.year} 款）`,
        `指导价 ${money(m.priceMin)} - ${money(m.priceMax)}；级别 ${m.level}；能源 ${m.energy}；用户评分 ${m.score.toFixed(1)}；月销 ${m.sales}；热度 ${m.hot}`,
        `车身 ${s.size}；轴距 ${s.wheelbase}mm；${s.seats} 座；零百 ${s.accel}s；能耗 ${s.consume}；整备质量 ${s.weight}kg；后备厢 ${s.trunk}L` +
          (s.range ? `；续航 ${s.range}km；充电 ${s.charge}` : '') + `；质保 ${s.warranty}`,
        `标签：${m.tags.join('、')}`,
        `版本与价格：\n${trims.join('\n')}`
      ].join('\n');
      return {
        ok: true,
        text,
        data: { kind: 'model', id: m.id, name: m.full, price: `${money(m.priceMin)}-${money(m.priceMax)}`, specs: s }
      };
    }
  },

  {
    name: 'compare_models',
    title: '车型参数对比',
    useWhen: '用户要在 2-3 款车之间做取舍、需要并排参数时使用。参数 id 必须来自 search_models。',
    parameters: {
      type: 'object',
      properties: { ids: { type: 'array', items: { type: 'string' }, description: '2-3 个车型 id' } },
      required: ['ids']
    },
    run(a) {
      const ids = list(a, 'ids').slice(0, 3);
      const picked = ids.map((id) => getModel(id)).filter(Boolean) as (typeof models)[number][];
      if (picked.length < 2) return { ok: false, text: '请提供 2-3 个有效车型 id。' };
      const rows: [string, (m: (typeof models)[number]) => string][] = [
        ['指导价', (m) => `${priceText(m.priceMin)}-${priceText(m.priceMax)} 万`],
        ['级别/能源', (m) => `${m.level}/${m.energy}`],
        ['尺寸', (m) => specsFor(m).size],
        ['轴距', (m) => `${specsFor(m).wheelbase}mm`],
        ['零百', (m) => `${specsFor(m).accel}s`],
        ['能耗', (m) => specsFor(m).consume],
        ['续航', (m) => (specsFor(m).range ? `${specsFor(m).range}km` : '—')],
        ['评分/月销', (m) => `${m.score.toFixed(1)} / ${m.sales}`]
      ];
      const header = `参数 | ${picked.map((m) => m.name).join(' | ')}`;
      const body = rows.map(([label, fn]) => `${label} | ${picked.map(fn).join(' | ')}`).join('\n');
      return {
        ok: true,
        text: `${header}\n${body}`,
        data: { kind: 'compare', names: picked.map((m) => m.full), rows: rows.length }
      };
    }
  },

  {
    name: 'list_legends',
    title: '古董车 / 超跑目录',
    useWhen: '用户想了解全球古董车或超跑藏品，按年代、产地、动力筛选或看性能天梯时使用。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['classic', 'super'], description: 'classic 古董车 / super 超跑' },
        country: { type: 'string', description: '产地，如 意大利 / 德国 / 英国 / 美国 / 法国 / 日本' },
        era: { type: 'string', description: '古董车年代，如 1960s' },
        energy: { type: 'string', description: '超跑动力，如 纯电 / 混动 / 燃油' },
        sort: { type: 'string', enum: ['value', 'accel', 'power', 'year'], description: '排序依据' },
        limit: { type: 'number', description: '返回条数，默认 8' }
      },
      required: ['type']
    },
    run(a) {
      const type = str(a, 'type', 'classic') === 'super' ? 'super' : 'classic';
      const country = str(a, 'country');
      const era = str(a, 'era');
      const energy = str(a, 'energy');
      const sort = str(a, 'sort', type === 'super' ? 'accel' : 'value');
      const limit = Math.min(Math.max(num(a, 'limit', 8) || 8, 1), 20);

      if (type === 'classic') {
        let rows = classics.filter((c) => (!country || c.country === country) && (!era || c.era === era));
        rows = rows.sort((x, y) =>
          sort === 'year' ? x.year - y.year : sort === 'value' ? y.valueUsd - x.valueUsd : y.year - x.year
        );
        if (!rows.length) {
          return {
            ok: true,
            empty: true,
            text: `没有符合条件的古董车（产地 ${country || '不限'} / 年代 ${era || '不限'}）。站内古董车共 ${classics.length} 台：${classics.map((c) => c.name).join('、')}。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
            data: { kind: 'classics', items: [], empty: true, sample: classics.slice(0, 6).map((c) => `${c.name}（${c.era} · ${c.country}）`) }
          };
        }
        const top = rows.slice(0, limit);
        return {
          ok: true,
          text: `古董车藏品 ${rows.length} 台，列前 ${top.length}（id | 名称 | 年代·产地 | 拍卖参考）：\n${top.map(legendLine).join('\n')}`,
          data: { kind: 'classics', items: top.map((c) => ({ id: c.id, name: c.name, era: c.era, country: c.country })) }
        };
      }
      let rows = supercars.filter((s) => (!country || s.country === country) && (!energy || s.energy === energy));
      rows = rows.sort((x, y) =>
        sort === 'power' ? y.power - x.power : sort === 'value' ? y.price - x.price : sort === 'year' ? y.year - x.year : x.accel - y.accel
      );
      if (!rows.length) {
        return {
          ok: true,
          empty: true,
          text: `没有符合条件的超跑（产地 ${country || '不限'} / 动力 ${energy || '不限'}）。站内超跑共 ${supercars.length} 台：${supercars.map((s) => s.name).join('、')}。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
          data: { kind: 'supers', items: [], empty: true, sample: supercars.slice(0, 6).map((x) => `${x.name}（0-100 ${x.accel}s）`) }
        };
      }
      const top = rows.slice(0, limit);
      return {
        ok: true,
        text: `超跑 ${rows.length} 台，列前 ${top.length}（id | 名称 | 产地 | 功率 | 零百 | 价格）：\n${top
          .map((s) => `${s.id} | ${s.name} | ${s.country} | ${s.power}kW | ${s.accel}s | ${(s.price / 10000).toFixed(0)} 万美元`)
          .join('\n')}`,
        data: { kind: 'supers', items: top.map((s) => ({ id: s.id, name: s.name, accel: s.accel, power: s.power })) }
      };
    }
  },

  {
    name: 'legend_detail',
    title: '藏品详情',
    useWhen: '用户追问某台古董车或超跑的故事、技术参数、产量、拍卖价时使用。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['classic', 'super'] },
        id: { type: 'string', description: '藏品 id' }
      },
      required: ['type', 'id']
    },
    run(a) {
      const type = str(a, 'type', 'classic');
      const id = str(a, 'id');
      if (type === 'super') {
        const s = getSuper(id);
        if (!s) return { ok: false, text: `没找到超跑 ${id}` };
        return {
          ok: true,
          text: `${s.name}（${s.maker}，${s.year}，${s.country}）\n能源 ${s.energy}；功率 ${s.power}kW；零百 ${s.accel}s；极速 ${s.top}km/h；${s.limited ? `限量 ${s.limited} 台；` : ''}参考价 ${(s.price / 10000).toFixed(0)} 万美元\n${s.story || ''}`,
          data: { kind: 'legend', id: s.id, name: s.name }
        };
      }
      const c = getClassic(id);
      if (!c) return { ok: false, text: `没找到古董车 ${id}` };
      return {
        ok: true,
        text: `${c.name}（${c.maker}，${c.year}，${c.country}，${c.era}）\n发动机 ${c.engine}；功率 ${c.power}；当年产量 ${c.produced} 台；拍卖参考 ${(c.valueUsd / 10000).toFixed(0)} 万美元\n${c.story || ''}`,
        data: { kind: 'legend', id: c.id, name: c.name }
      };
    }
  },

  {
    name: 'search_used',
    title: '二手车车源',
    useWhen: '用户问「有没有二手 X」「预算 X 万能买什么二手车」「某城市车源」时使用。',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: '关键词，如车型名或品牌' },
        brand: { type: 'string', description: '品牌中文名或 id' },
        priceMax: { type: 'number', description: '预算上限（万元）' },
        priceMin: { type: 'number', description: '预算下限（万元）' },
        city: { type: 'string', description: '城市，如 北京 / 上海 / 杭州' },
        grade: { type: 'string', description: '车况等级：准新车 / 精品 / 良好' },
        certified: { type: 'boolean', description: '是否只看官方认证车源' },
        limit: { type: 'number', description: '返回条数，默认 6' }
      }
    },
    run(a) {
      const q = str(a, 'q').toLowerCase();
      const brandId = resolveBrand(str(a, 'brand'));
      const pMax = num(a, 'priceMax', Infinity);
      const pMin = num(a, 'priceMin', 0);
      const city = str(a, 'city');
      const grade = str(a, 'grade');
      const cert = a.certified === true;
      const limit = Math.min(Math.max(num(a, 'limit', 6) || 6, 1), 20);

      let rows = usedCars.filter((u) => {
        const m = getModel(u.modelId);
        if (brandId && m?.brand !== brandId) return false;
        if (u.price > pMax || u.price < pMin) return false;
        if (city && !u.city.includes(city)) return false;
        if (grade && u.grade !== grade) return false;
        if (cert && !u.certified) return false;
        if (q && !`${u.title}${m?.full || ''}${u.tags.join('')}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (!rows.length) {
        const sample = usedCars
          .slice(0, 6)
          .map((u) => `${u.title}（${priceText(u.price)} 万 · ${u.city}）`)
          .join('；');
        return {
          ok: true,
          empty: true,
          text: `站内没有符合条件的车源。当前二手车库共 ${usedCars.length} 台，数据集范围参考（不是本次筛选结果）：${sample}。建议放宽预算、车况或城市限制后重查；不要推荐清单之外的车型。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
          data: { kind: 'used', items: [], empty: true, sample: usedCars.slice(0, 6).map((u) => `${u.title}（${priceText(u.price)} 万 · ${u.city}）`) }
        };
      }
      rows = rows.sort((x, y) => x.price - y.price).slice(0, limit);
      return {
        ok: true,
        text: `符合条件 ${rows.length} 台（id | 标题 | 年份/里程 | 报价 | 城市 | 车况）：\n${rows.map(usedLine).join('\n')}`,
        data: { kind: 'used', items: rows.map((u) => ({ id: u.id, title: u.title, price: `${priceText(u.price)} 万`, city: u.city })) }
      };
    }
  },

  {
    name: 'estimate_value',
    title: '二手车估值',
    useWhen: '用户想知道某款车开了几年、多少公里后值多少钱时使用。车龄由上牌年份推算，里程单位万公里。',
    parameters: {
      type: 'object',
      properties: {
        model: { type: 'string', description: '车型 id 或名称，如 han-dmi 或「汉 DM-i」' },
        year: { type: 'number', description: `上牌年份（当前 ${NOW_YEAR} 年）` },
        mileage: { type: 'number', description: '行驶里程（万公里），0-30' },
        grade: { type: 'string', description: '车况：准新车 / 精品 / 良好' },
        city: { type: 'string', description: '城市，如 北京 / 成都' }
      },
      required: ['model', 'year', 'mileage']
    },
    run(a) {
      const key = str(a, 'model');
      let m = getModel(key);
      if (!m && key) {
        const k = key.toLowerCase();
        m = models.find((x) => x.full.includes(key) || x.name.toLowerCase() === k);
      }
      if (!m) return { ok: false, text: `没找到车型「${key}」，先用 search_models 拿 id。` };
      const grade = usedGrades.includes(str(a, 'grade')) ? str(a, 'grade') : '精品';
      const city = CITIES.includes(str(a, 'city')) ? str(a, 'city') : '北京';
      const v = estimateValue({ modelId: m.id, year: num(a, 'year', NOW_YEAR - 2), mileage: num(a, 'mileage', 3), grade, city });
      if (!v) return { ok: false, text: '估值参数不合法：里程需在 0-30 万公里之间。' };
      const near = v.near.map((u) => `${u.title}：${priceText(u.price)} 万`).join('；');
      return {
        ok: true,
        text: [
          `${v.full} 在 ${grade} 车况、${city} 的预估成交价 ${v.mid.toFixed(1)} 万元（合理区间 ${v.low.toFixed(1)} ~ ${v.high.toFixed(1)} 万）`,
          `价格构成：${v.lines.map(([label, , val]) => `${label} ${val}`).join(' / ')}`,
          `相近在售车源：${near}`
        ].join('\n'),
        data: { kind: 'valuation', mid: v.mid, low: v.low, high: v.high, name: v.full }
      };
    }
  },

  {
    name: 'loan_calc',
    title: '车贷试算',
    useWhen: '用户要算月供、首付、总利息时使用。车价单位万元，首付比例 0-1，年利率为百分数（如 4.9 表示 4.9%）。',
    parameters: {
      type: 'object',
      properties: {
        price: { type: 'number', description: '车价（万元）' },
        downPct: { type: 'number', description: '首付比例，0-1，如 0.3' },
        rate: { type: 'number', description: '年利率百分数，如 4.9' },
        months: { type: 'number', description: '期数，如 36' },
        method: { type: 'string', enum: ['equal', 'principal'], description: 'equal 等额本息 / principal 等额本金' }
      },
      required: ['price', 'downPct', 'rate', 'months']
    },
    run(a) {
      /* 兼容两种写法：0.3（比例）与 30（百分数） */
      const rawDown = num(a, 'downPct');
      const downPct = rawDown > 0 && rawDown <= 1 ? rawDown * 100 : rawDown;
      const r = calcLoan({
        price: num(a, 'price'),
        downPct,
        rate: num(a, 'rate'),
        months: num(a, 'months', 36),
        method: str(a, 'method', 'equal') === 'principal' ? 'principal' : 'equal'
      });
      if (!r) return { ok: false, text: '参数不合法：车价需大于 0，首付比例 0-100%，期数 1-120。' };
      const pay = Math.round(r.firstPay * 10000);
      const interest = Math.round(r.totalInterest * 10000);
      return {
        ok: true,
        text: [
          `${r.method === 'equal' ? '等额本息' : '等额本金'}：车价 ${r.price} 万，首付 ${r.down.toFixed(2)} 万（${downPct}%），贷款 ${r.P.toFixed(2)} 万，${r.n} 期，年利率 ${r.rate}%`,
          `月供 ${r.method === 'equal' ? `${pay.toLocaleString('zh-CN')} 元（每月固定）` : `${pay.toLocaleString('zh-CN')} 元（每月递减约 ${Math.round(r.decrement * 10000).toLocaleString('zh-CN')} 元）`}`,
          `总利息 ${interest.toLocaleString('zh-CN')} 元，本息合计 ${Math.round(r.P * 10000 + interest).toLocaleString('zh-CN')} 元`
        ].join('\n'),
        data: { kind: 'loan', firstPay: pay, totalInterest: interest, months: r.n, downPct }
      };
    }
  },

  {
    name: 'vin_decode',
    title: 'VIN 车架号解析',
    useWhen: '用户给出一串 17 位车架号，想验证校验位或查厂商、年份、产地时使用。',
    parameters: {
      type: 'object',
      properties: { vin: { type: 'string', description: '17 位 VIN，不含 I/O/Q' } },
      required: ['vin']
    },
    run(a) {
      const parsed = parseVin(str(a, 'vin'));
      if ('error' in parsed) return { ok: false, text: parsed.error };
      const r = parsed.result;
      return {
        ok: true,
        text: `VIN ${r.value}：第 9 位校验码${r.ok ? '通过' : `不匹配（应为 ${r.expect}）`}；制造商 ${r.maker}；车型年份 ${r.year ?? '未知'}；工厂码 ${r.plant}；序列号 ${r.serial}`,
        data: { kind: 'vin', ok: r.ok, maker: r.maker, year: r.year }
      };
    }
  },

  {
    name: 'retention_rank',
    title: '保值率排行',
    useWhen: '用户问哪些车保值、三年后能卖多少钱、想做长期持有成本判断时使用。',
    parameters: {
      type: 'object',
      properties: { limit: { type: 'number', description: '返回条数，默认 8' } }
    },
    run(a) {
      const limit = Math.min(Math.max(num(a, 'limit', 8) || 8, 1), 20);
      const rows = retentionRank(limit);
      return {
        ok: true,
        text: `三年保值率前 ${rows.length}：\n${rows
          .map((x, i) => `${i + 1}. ${x.full}（${x.brandName}）${(x.rate * 100).toFixed(0)}%`)
          .join('\n')}`,
        data: { kind: 'retention', items: rows.map((x) => ({ name: x.full, rate: x.rate })) }
      };
    }
  },

  {
    name: 'search_topics',
    title: '技术社区话题',
    useWhen: '用户想找站内技术讨论、修复经验、赛事档案，或问「有没有人聊过 X」时使用。',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: '关键词，如 干式油底壳 / 勒芒 / 化油器' },
        cat: { type: 'string', description: '分类，如 发动机 / 底盘 / 修复工艺 / 超跑技术' },
        limit: { type: 'number', description: '返回条数，默认 5' }
      }
    },
    run(a) {
      const q = str(a, 'q').toLowerCase();
      const cat = str(a, 'cat');
      const limit = Math.min(Math.max(num(a, 'limit', 5) || 5, 1), 10);
      const rows = topics
        .filter((t) => {
          if (cat && !t.cat.includes(cat)) return false;
          if (q && !`${t.title}${t.summary}${t.tags.join('')}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((x, y) => y.views - x.views)
        .slice(0, limit);
      if (!rows.length) {
        return {
          ok: true,
          empty: true,
          text: `社区里没有匹配「${q || cat || '该条件'}」的话题。当前共 ${topics.length} 个话题，可建议用户自己发起讨论，或换个关键词。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
          data: { kind: 'topics', items: [], empty: true, sample: topics.slice(0, 6).map((t) => t.title) }
        };
      }
      return {
        ok: true,
        text: `相关话题 ${rows.length} 个（id | 标题 | 分类 | 浏览/回复）：\n${rows
          .map((t) => `${t.id} | ${t.title} | ${t.cat} | ${t.views}/${t.replies}`)
          .join('\n')}`,
        data: { kind: 'topics', items: rows.map((t) => ({ id: t.id, title: t.title, cat: t.cat })) }
      };
    }
  },

  {
    name: 'search_research',
    title: '技术档案库',
    useWhen: '用户问技术原理、结构演化、历史档案（如单体壳、空气动力学、某台赛车的技术细节）时使用。',
    parameters: {
      type: 'object',
      properties: {
        q: { type: 'string', description: '关键词' },
        type: { type: 'string', description: '档案类型，如 技术档案 / 车型研究' },
        era: { type: 'string', description: '年代，如 1960s' },
        limit: { type: 'number', description: '返回条数，默认 4' }
      }
    },
    run(a) {
      const q = str(a, 'q').toLowerCase();
      const type = str(a, 'type');
      const era = str(a, 'era');
      const limit = Math.min(Math.max(num(a, 'limit', 4) || 4, 1), 8);
      const rows = researches
        .filter((r) => {
          if (type && !r.type.includes(type)) return false;
          if (era && r.era !== era) return false;
          if (q && !`${r.title}${r.summary}${r.points.join('')}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .slice(0, limit);
      if (!rows.length) {
        return {
          ok: true,
          empty: true,
          text: `档案库里没有匹配的专题。现有 ${researches.length} 篇：${researches.map((r) => r.title).join('、')}。回答时必须说明没有匹配项，只能引用上面列出的站内条目，不要补充清单之外的车型。`,
          data: { kind: 'research', items: [], empty: true, sample: researches.slice(0, 5).map((r) => r.title) }
        };
      }
      return {
        ok: true,
        text: `档案 ${rows.length} 篇（id | 标题 | 年代/产地 | 摘要）：\n${rows
          .map((r) => `${r.id} | ${r.title} | ${r.era}·${r.country} | ${r.summary.slice(0, 60)}`)
          .join('\n')}`,
        data: { kind: 'research', items: rows.map((r) => ({ id: r.id, title: r.title })) }
      };
    }
  },

  {
    name: 'remember_fact',
    title: '写入长期记忆',
    useWhen:
      '用户透露了可复用的个人信息（预算、城市、在开的车、关注点、身份、长期偏好）且值得以后记住时使用；一次性问题不要写。',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: '要记住的事实，一句话，第三人称或原话均可' },
        tags: { type: 'array', items: { type: 'string' }, description: '标签，如 预算 / 城市 / 现有车辆 / 偏好' }
      },
      required: ['text']
    },
    async run(a) {
      const text = str(a, 'text');
      if (!text) return { ok: false, text: '记忆内容为空' };
      const fact = await addFact(text, { tags: list(a, 'tags'), source: 'user' });
      return {
        ok: true,
        text: `已写入长期记忆（${fact.id}）：${fact.text}${fact.vec ? '（含向量索引）' : '（仅关键词索引）'}`,
        data: { kind: 'memory_write', id: fact.id, text: fact.text }
      };
    }
  },

  {
    name: 'recall_facts',
    title: '检索长期记忆',
    useWhen: '需要回忆用户此前说过的预算、城市、车型偏好等背景时使用；如果对话上下文已经包含这些信息则不必重复检索。',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '检索问句，如「用户的预算和城市」' },
        topK: { type: 'number', description: '返回条数，默认 4' }
      },
      required: ['query']
    },
    async run(a) {
      const q = str(a, 'query');
      if (!q) return { ok: false, text: '检索词为空' };
      const hits = await searchFacts(q, { topK: Math.min(Math.max(num(a, 'topK', 4) || 4, 1), 8) });
      if (!hits.length) return { ok: true, text: '长期记忆里没有相关内容。', data: { kind: 'memory_hits', items: [] } };
      return {
        ok: true,
        text: `命中 ${hits.length} 条记忆：\n${hits.map((h, i) => `${i + 1}. ${h.fact.text}（相关度 ${h.score.toFixed(2)}）`).join('\n')}`,
        data: { kind: 'memory_hits', items: hits.map((h) => ({ id: h.fact.id, text: h.fact.text, score: h.score })) }
      };
    }
  },

  {
    name: 'run_in_sandbox',
    title: '沙箱计算',
    useWhen:
      '需要精确数值计算（复利、折旧序列、税费组合、单位换算、多次试算对比）时使用：写一段 JavaScript，用 return 返回结果。沙箱无网络、无文件系统、2 秒超时，只有 Math/JSON/Date 等纯计算能力。',
    parameters: {
      type: 'object',
      properties: {
        purpose: { type: 'string', description: '一句话说明这段代码要算什么' },
        code: {
          type: 'string',
          description: 'JavaScript 函数体（不要包 function 声明），用 return 返回结果；可用 console.log 输出过程'
        }
      },
      required: ['code']
    },
    async run(a) {
      const { runSandbox } = await import('./sandbox');
      const r = await runSandbox(str(a, 'code'), { purpose: str(a, 'purpose') });
      if (!r.ok) return { ok: false, text: `沙箱执行失败：${r.error}\n${r.logs?.length ? `输出：${r.logs.join(' / ')}` : ''}`, data: { kind: 'sandbox', ok: false } };
      return {
        ok: true,
        text: `沙箱执行 ${r.ms}ms，返回值：${JSON.stringify(r.value)}${r.logs.length ? `\n控制台：${r.logs.join(' / ')}` : ''}`,
        data: { kind: 'sandbox', ok: true, code: str(a, 'code'), ms: r.ms, value: r.value, logs: r.logs }
      };
    }
  }
];

export const TOOL_MAP = new Map(TOOLS.map((t) => [t.name, t]));

/** 生成给 LLM 的 schema；hints 来自 RSI 基因组（可被自进化改写） */
export function toolSchemas(hints: Record<string, string> = {}): ToolSchema[] {
  return TOOLS.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: `${t.title}：${hints[t.name] ? `${hints[t.name]} ` : ''}${t.useWhen}`,
      parameters: t.parameters
    }
  }));
}

/** 执行工具：错误不抛出，转成可读文本让模型自我纠正 */
/* ---------------- 结果缓存 ----------------
   站内数据是静态种子集，同一个「Model Y 2022 / 4.5 万公里 / 精品」会被反复问；
   确定性工具结果短时间内完全一致，缓存可以省掉一次完整工具循环（数十秒）。
   只缓存成功且非空的结果；空结果不缓存，避免"刚发的话题查不到"被记住。 */

const CACHE_TTL_MS = Number(process.env.AI_TOOL_CACHE_TTL_MS || 300_000);

/** 纯计算 + 静态目录类工具；记忆类（remember/recall）与沙箱不缓存 */
const CACHEABLE = new Set([
  'search_models',
  'model_detail',
  'compare_models',
  'list_legends',
  'legend_detail',
  'search_used',
  'search_research',
  'estimate_value',
  'loan_calc',
  'vin_decode',
  'retention_rank'
]);

interface CacheEntry {
  at: number;
  result: ToolResult;
}

const cache = new Map<string, CacheEntry>();
let cacheHits = 0;
let cacheMisses = 0;

function stableKey(name: string, args: Args): string {
  const keys = Object.keys(args || {}).sort();
  return `${name}|${JSON.stringify(keys.map((k) => [k, args[k]]))}`;
}

/** 缓存命中情况（运行时面板用） */
export function toolCacheStats() {
  const total = cacheHits + cacheMisses;
  return {
    size: cache.size,
    hits: cacheHits,
    misses: cacheMisses,
    hitRate: total ? Number((cacheHits / total).toFixed(3)) : 0,
    ttlMs: CACHE_TTL_MS
  };
}

export function clearToolCache() {
  cache.clear();
  cacheHits = 0;
  cacheMisses = 0;
}

export async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult & { name: string; title: string }> {
  const def = TOOL_MAP.get(name);
  if (!def) return { ok: false, name, title: name, text: `未知工具 ${name}，可用工具：${TOOLS.map((t) => t.name).join(', ')}` };
  const t0 = Date.now();
  const key = CACHEABLE.has(name) ? stableKey(name, args || {}) : '';

  if (key) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      cacheHits += 1;
      return { ...hit.result, name, title: def.title, ms: Date.now() - t0, cached: true };
    }
  }

  try {
    const r = await def.run(args || {});
    const out = { ...r, name, title: def.title, ms: r.ms ?? Date.now() - t0 };
    if (key && r.ok && !r.empty) {
      cacheMisses += 1;
      cache.set(key, { at: Date.now(), result: { ...r, ms: out.ms } });
      /* 简单上限，防止长跑进程无限增长 */
      if (cache.size > 500) {
        const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at).slice(0, 100);
        for (const [k] of oldest) cache.delete(k);
      }
    }
    return out;
  } catch (e) {
    return {
      ok: false,
      name,
      title: def.title,
      text: `工具执行异常：${e instanceof Error ? e.message : String(e)}`,
      ms: Date.now() - t0
    };
  }
}

/** 工具清单摘要（给 UI / MCP 列表用） */
export function toolCatalog() {
  return TOOLS.map((t) => ({ name: t.name, title: t.title, useWhen: t.useWhen }));
}

/* 让 TS 知道这些导入被用到了（供 build 期 tree-shake 提示） */
export const _data_refs = { classics, supercars, usedCars, topics, researches, getTopic, getUsed, getResearch };
