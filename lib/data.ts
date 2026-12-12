/* =========================================================
   汽车仓库 · 数据层（TypeScript 版）
   由 legacy/js/data.js 迁移而来：类型声明 + 具名导出
   所有车型 / 品牌 / 资讯 / 典藏 / 二手车 / 社区数据集中在此
   ========================================================= */

export type CarBody = 'sedan' | 'suv' | 'mpv' | 'coupe';

export interface Brand {
  id: string; name: string; initial: string; founded: number; country: string;
  type: string; color: string; hot: boolean; desc: string;
}

export interface Model {
  id: string; brand: string; name: string; full: string; level: string; energy: string;
  body: CarBody; priceMin: number; priceMax: number; score: number; sales: number;
  year: number; tags: string[]; color: string; hot: number;
}

export interface NewsFigure { v: string; l: string }

export interface NewsItem {
  id: string; cat: string; hot?: boolean; date: string; author: string; read: number;
  title: string; summary: string; cover: string; body: string[]; fig: NewsFigure;
}

export interface Review {
  user: string; avatar: string; model: string; score: number; date: string;
  title: string; content: string; likes: number; tags: string[];
}

export interface Classic {
  id: string; name: string; brand: string; maker: string; year: number; country: string;
  era: string; body: CarBody; color: string; valueUsd: number; produced: number;
  engine: string; power: string; tags: string[]; story?: string;
}

export interface Supercar {
  id: string; name: string; brand: string; maker: string; year: number; country: string;
  energy: string; body: CarBody; color: string; price: number; power: number;
  accel: number; top: number; limited?: number; tags: string[]; story?: string;
}

export interface UsedCar {
  id: string; modelId: string; title: string; year: number; mileage: number;
  price: number; newPrice: number; city: string; grade: string; certified: boolean;
  dealer: string; color: string; tags: string[];
}

export interface Topic {
  id: string; cat: string; title: string; author: string; color: string; date: string;
  views: number; likes: number; replies: number; sticky?: boolean; featured?: boolean;
  summary: string; body: string[]; tags: string[]; refId?: string; user?: boolean;
}

export interface Reply {
  id: string; topicId: string; author: string; color: string; date: string;
  content: string; likes: number;
}

export interface Research {
  id: string; title: string; era: string; country: string; type: string; author: string;
  date: string; read: number; cover: string; summary: string; points: string[]; body: string[];
}

export interface TrimName { suffix: string; diff: number; drive: string; power: string; range?: string }
export interface PriceBand { label: string; min: number; max: number }



const AH: any = {};

AH.brands = [
  { id: 'byd',      name: '比亚迪', initial: 'BYD', founded: 1995, country: '中国',   type: '新能源', color: '#2f5ee0', hot: true,  desc: '新能源汽车领导者，王朝 + 海洋双网布局' },
  { id: 'tesla',    name: '特斯拉', initial: 'T',   founded: 2003, country: '美国',   type: '纯电',   color: '#c8102e', hot: true,  desc: '以软件定义汽车，Model 3 / Y 全球热销' },
  { id: 'vw',       name: '大众',   initial: 'VW',  founded: 1937, country: '德国',   type: '燃油·纯电', color: '#0b3d91', hot: true,  desc: '国民车基因，帕萨特 / 途观长期霸榜' },
  { id: 'toyota',   name: '丰田',   initial: 'TO',  founded: 1937, country: '日本',   type: '燃油·混动', color: '#d0021b', hot: true,  desc: '混动技术成熟，可靠性口碑出色' },
  { id: 'honda',    name: '本田',   initial: 'H',   founded: 1948, country: '日本',   type: '燃油·混动', color: '#e01f26', hot: true,  desc: '地球梦发动机，空间与操控兼顾' },
  { id: 'benz',     name: '奔驰',   initial: 'B',   founded: 1926, country: '德国',   type: '燃油·纯电', color: '#1a1a1a', hot: true,  desc: '豪华标杆，C 级 / GLC 深受商务青睐' },
  { id: 'bmw',      name: '宝马',   initial: 'BMW', founded: 1916, country: '德国',   type: '燃油·纯电', color: '#0166b1', hot: true,  desc: '后驱操控乐趣，3 系运动轿车代表' },
  { id: 'audi',     name: '奥迪',   initial: 'A',   founded: 1909, country: '德国',   type: '燃油·纯电', color: '#bb0a30', hot: true,  desc: 'quattro 四驱与灯厂科技感' },
  { id: 'li',       name: '理想',   initial: 'LI',  founded: 2015, country: '中国',   type: '增程',   color: '#0a6c74', hot: true,  desc: '家庭用车定位，冰箱彩电大沙发' },
  { id: 'nio',      name: '蔚来',   initial: 'NIO', founded: 2014, country: '中国',   type: '纯电',   color: '#00a0a8', hot: true,  desc: '换电体系与用户社区运营见长' },
  { id: 'xpeng',    name: '小鹏',   initial: 'XP',  founded: 2014, country: '中国',   type: '纯电',   color: '#00b0bf', hot: false, desc: '智能驾驶全栈自研，G6 性价比突出' },
  { id: 'aito',     name: '问界',   initial: 'AITO',founded: 2021, country: '中国',   type: '增程·纯电', color: '#5b3cc4', hot: true,  desc: '华为智驾加持，M7 / M9 增长迅猛' },
  { id: 'geely',    name: '吉利',   initial: 'G',   founded: 1986, country: '中国',   type: '燃油·纯电', color: '#0f4fa8', hot: false, desc: 'CMA 架构，星越 L 质感越级' },
  { id: 'changan',  name: '长安',   initial: 'CA',  founded: 1862, country: '中国',   type: '燃油·纯电', color: '#1b4f9c', hot: false, desc: '蓝鲸动力，CS75 PLUS 销量常青' },
  { id: 'wuling',   name: '五菱',   initial: 'WL',  founded: 1958, country: '中国',   type: '纯电',   color: '#c8102e', hot: false, desc: '人民代步车，宏光 MINIEV 现象级爆款' },
  { id: 'porsche',  name: '保时捷', initial: 'P',   founded: 1931, country: '德国',   type: '燃油·纯电', color: '#b12b28', hot: false, desc: '跑车血统，911 是永恒的精神图腾' },
  { id: 'nissan',   name: '日产',   initial: 'N',   founded: 1933, country: '日本',   type: '燃油·纯电', color: '#c3002f', hot: false, desc: '大沙发座椅，轩逸家轿销量担当' },
  { id: 'gwm',      name: '长城',   initial: 'GW',  founded: 1984, country: '中国',   type: '燃油·混动', color: '#8a6d3b', hot: false, desc: '坦克硬派越野，皮卡市占率第一' }
];

AH.models = [
  { id: 'han-dmi',    brand: 'byd',     name: '汉 DM-i',        full: '比亚迪 汉 DM-i',       level: '轿车', energy: '插混', body: 'sedan', priceMin: 16.98, priceMax: 24.98, score: 4.7, sales: 12800, year: 2025, tags: ['超长续航', '刀片电池', '行政级'], color: '#2f5ee0', hot: 98 },
  { id: 'song-plus',  brand: 'byd',     name: '宋PLUS DM-i',   full: '比亚迪 宋PLUS DM-i',   level: 'SUV',  energy: '插混', body: 'suv',   priceMin: 12.98, priceMax: 18.98, score: 4.6, sales: 21400, year: 2025, tags: ['家用首选', '油耗低', '大空间'], color: '#1f6fd0', hot: 96 },
  { id: 'seagull',    brand: 'byd',     name: '海鸥',           full: '比亚迪 海鸥',          level: '轿车', energy: '纯电', body: 'sedan', priceMin: 6.98,  priceMax: 8.98,  score: 4.5, sales: 28900, year: 2025, tags: ['代步神器', '好停车', '低价高配'], color: '#2b7fe0', hot: 92 },
  { id: 'model-y',    brand: 'tesla',   name: 'Model Y',        full: '特斯拉 Model Y',       level: 'SUV',  energy: '纯电', body: 'suv',   priceMin: 26.39, priceMax: 36.39, score: 4.6, sales: 31200, year: 2025, tags: ['智能驾驶', '超充网络', '保值率高'], color: '#c8102e', hot: 99 },
  { id: 'model-3',    brand: 'tesla',   name: 'Model 3',        full: '特斯拉 Model 3',       level: '轿车', energy: '纯电', body: 'sedan', priceMin: 23.19, priceMax: 33.59, score: 4.5, sales: 15600, year: 2025, tags: ['操控精准', 'OTA 升级', '极简内饰'], color: '#e0303f', hot: 94 },
  { id: 'passat',     brand: 'vw',      name: '帕萨特',         full: '上汽大众 帕萨特',      level: '轿车', energy: '燃油', body: 'sedan', priceMin: 17.99, priceMax: 25.99, score: 4.4, sales: 9800,  year: 2025, tags: ['商务稳重', '空间大', '优惠大'], color: '#123f8a', hot: 78 },
  { id: 'tiguan-l',   brand: 'vw',      name: '途观L',          full: '上汽大众 途观L',       level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 19.99, priceMax: 27.99, score: 4.3, sales: 11200, year: 2025, tags: ['德系底盘', '四驱可选', '口碑稳'], color: '#1553a8', hot: 80 },
  { id: 'camry',      brand: 'toyota',  name: '凯美瑞',         full: '广汽丰田 凯美瑞',      level: '轿车', energy: '混动', body: 'sedan', priceMin: 17.18, priceMax: 25.98, score: 4.6, sales: 8700,  year: 2025, tags: ['省心耐用', '混动平顺', '保值'], color: '#c01523', hot: 85 },
  { id: 'highlander', brand: 'toyota',  name: '汉兰达',         full: '广汽丰田 汉兰达',      level: 'SUV',  energy: '混动', body: 'suv',   priceMin: 26.88, priceMax: 34.88, score: 4.5, sales: 6400,  year: 2025, tags: ['七座', '家用可靠', '混动省油'], color: '#a81622', hot: 76 },
  { id: 'accord',     brand: 'honda',   name: '雅阁',           full: '广汽本田 雅阁',        level: '轿车', energy: '燃油', body: 'sedan', priceMin: 17.98, priceMax: 25.98, score: 4.4, sales: 7900,  year: 2025, tags: ['运动化', '油耗低', '保值'], color: '#d21f2b', hot: 74 },
  { id: 'crv',        brand: 'honda',   name: 'CR-V',           full: '东风本田 CR-V',        level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 18.59, priceMax: 26.39, score: 4.3, sales: 12100, year: 2025, tags: ['空间魔术', '可靠', '保养便宜'], color: '#c22a32', hot: 82 },
  { id: 'benz-c',     brand: 'benz',    name: 'C级',            full: '北京奔驰 C级',         level: '轿车', energy: '燃油', body: 'sedan', priceMin: 33.48, priceMax: 37.98, score: 4.5, sales: 9300,  year: 2025, tags: ['豪华内饰', '品牌力', '商务'], color: '#1b1b1b', hot: 88 },
  { id: 'glc',        brand: 'benz',    name: 'GLC',            full: '北京奔驰 GLC',         level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 42.78, priceMax: 53.13, score: 4.4, sales: 6800,  year: 2025, tags: ['豪华 SUV', '四驱', '舒适'], color: '#2a2a2a', hot: 79 },
  { id: 'bmw-3',      brand: 'bmw',     name: '3系',            full: '华晨宝马 3系',         level: '轿车', energy: '燃油', body: 'sedan', priceMin: 29.99, priceMax: 39.99, score: 4.6, sales: 10500, year: 2025, tags: ['后驱操控', '运动', '年轻'], color: '#0166b1', hot: 90 },
  { id: 'bmw-x5',     brand: 'bmw',     name: 'X5',             full: '宝马 X5',             level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 61.50, priceMax: 80.00, score: 4.5, sales: 4200,  year: 2025, tags: ['大型 SUV', '直六', '气场强'], color: '#0a5a9e', hot: 72 },
  { id: 'a6l',        brand: 'audi',    name: 'A6L',            full: '一汽奥迪 A6L',         level: '轿车', energy: '燃油', body: 'sedan', priceMin: 42.79, priceMax: 65.68, score: 4.4, sales: 5600,  year: 2025, tags: ['行政座驾', 'quattro', '后排大'], color: '#8f0c26', hot: 70 },
  { id: 'li-l7',      brand: 'li',      name: 'L7',             full: '理想 L7',             level: 'SUV',  energy: '增程', body: 'suv',   priceMin: 30.18, priceMax: 37.98, score: 4.7, sales: 13900, year: 2025, tags: ['家庭旗舰', '空气悬架', '增程无焦虑'], color: '#0a6c74', hot: 95 },
  { id: 'li-l9',      brand: 'li',      name: 'L9',             full: '理想 L9',             level: 'SUV',  energy: '增程', body: 'suv',   priceMin: 42.98, priceMax: 45.98, score: 4.6, sales: 8200,  year: 2025, tags: ['六座', '冰箱彩电', '奶爸车'], color: '#0d7d86', hot: 86 },
  { id: 'es6',        brand: 'nio',     name: 'ES6',            full: '蔚来 ES6',            level: 'SUV',  energy: '纯电', body: 'suv',   priceMin: 33.80, priceMax: 39.60, score: 4.5, sales: 5100,  year: 2025, tags: ['换电', '服务好', '设计感'], color: '#00a0a8', hot: 75 },
  { id: 'g6',         brand: 'xpeng',   name: 'G6',             full: '小鹏 G6',             level: 'SUV',  energy: '纯电', body: 'suv',   priceMin: 20.99, priceMax: 27.69, score: 4.4, sales: 4700,  year: 2025, tags: ['800V 快充', '智驾', '性价比'], color: '#00a6b5', hot: 73 },
  { id: 'm7',         brand: 'aito',    name: 'M7',             full: '问界 M7',             level: 'SUV',  energy: '增程', body: 'suv',   priceMin: 24.98, priceMax: 32.98, score: 4.6, sales: 16800, year: 2025, tags: ['华为智驾', '大五座', '鸿蒙座舱'], color: '#5b3cc4', hot: 93 },
  { id: 'm9',         brand: 'aito',    name: 'M9',             full: '问界 M9',             level: 'SUV',  energy: '增程', body: 'suv',   priceMin: 46.98, priceMax: 56.98, score: 4.7, sales: 11300, year: 2025, tags: ['旗舰', '投影大灯', '六座'], color: '#6b4ad0', hot: 91 },
  { id: 'xingyue-l',  brand: 'geely',   name: '星越L',          full: '吉利 星越L',          level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 13.72, priceMax: 18.52, score: 4.4, sales: 9600,  year: 2025, tags: ['越级质感', 'CMA', '动力强'], color: '#0f4fa8', hot: 77 },
  { id: 'cs75',       brand: 'changan', name: 'CS75 PLUS',      full: '长安 CS75 PLUS',      level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 12.29, priceMax: 16.99, score: 4.3, sales: 10900, year: 2025, tags: ['性价比', '蓝鲸动力', '空间'], color: '#1b4f9c', hot: 81 },
  { id: 'miniev',     brand: 'wuling',  name: '宏光MINIEV',     full: '五菱 宏光MINIEV',     level: '轿车', energy: '纯电', body: 'sedan', priceMin: 3.28,  priceMax: 9.99,  score: 4.2, sales: 14500, year: 2025, tags: ['代步', '城市通勤', '改装文化'], color: '#c8102e', hot: 68 },
  { id: 'p911',       brand: 'porsche', name: '911',            full: '保时捷 911',          level: '跑车', energy: '燃油', body: 'coupe', priceMin: 131.80, priceMax: 250.80, score: 4.8, sales: 420,  year: 2025, tags: ['水平对置', '赛道', '梦想之车'], color: '#b12b28', hot: 89 },
  { id: 'sylphy',     brand: 'nissan',  name: '轩逸',           full: '东风日产 轩逸',        level: '轿车', energy: '燃油', body: 'sedan', priceMin: 9.98,  priceMax: 17.49, score: 4.3, sales: 13700, year: 2025, tags: ['大沙发', '省油', '家轿'], color: '#c3002f', hot: 84 },
  { id: 'tank300',    brand: 'gwm',     name: '坦克300',        full: '长城 坦克300',        level: 'SUV',  energy: '燃油', body: 'suv',   priceMin: 19.98, priceMax: 30.28, score: 4.6, sales: 7200,  year: 2025, tags: ['硬派越野', '三把锁', '改装'], color: '#8a6d3b', hot: 87 },
  { id: 'd9',         brand: 'byd',     name: '腾势D9',         full: '腾势 D9',             level: 'MPV',  energy: '插混', body: 'mpv',   priceMin: 33.98, priceMax: 66.00, score: 4.6, sales: 9900,  year: 2025, tags: ['商务 MPV', '航空座椅', '宜商宜家'], color: '#25489b', hot: 83 },
  { id: 'sienna',     brand: 'toyota',  name: '赛那',           full: '广汽丰田 赛那',        level: 'MPV',  energy: '混动', body: 'mpv',   priceMin: 29.98, priceMax: 41.18, score: 4.5, sales: 6100,  year: 2025, tags: ['七座 MPV', '混动省油', '空间王'], color: '#b81b26', hot: 71 }
];

/* 车型版本（配置款）——按车型基础价自动衍生，仅用于展示 */
AH.trimNames = [
  { suffix: '精英版',   diff: 0,    drive: '前置前驱', power: '150kW', range: '—' },
  { suffix: '豪华版',   diff: 2.2,  drive: '前置前驱', power: '170kW', range: '—' },
  { suffix: '尊贵版',   diff: 4.6,  drive: '四驱',     power: '200kW', range: '—' },
  { suffix: '旗舰版',   diff: 7.0,  drive: '四驱',     power: '230kW', range: '—' }
];

AH.news = [
  {
    id: 'n1', cat: '行业', hot: true, date: '2026-12-10', author: '汽车仓库 · 行业组', read: 128400,
    title: '11 月新能源渗透率突破 58%，插混增速首次超过纯电',
    summary: '乘联会最新数据显示，11 月国内新能源乘用车零售量达 132 万辆，渗透率升至 58.3%，其中插混与增程车型同比增长 41%，成为增长主引擎。',
    cover: 'linear-gradient(135deg,#25489b,#0a6c74)',
    body: [
      '乘联会最新发布的数据显示，2026 年 11 月国内新能源乘用车零售量达到 132 万辆，同比增长 24.6%，新能源渗透率升至 58.3%，再创历史新高。',
      '值得注意的是，插电混动与增程式车型的同比增速达到 41%，首次超过纯电动车型的 18%。分析认为，在充电基础设施仍不均衡的三四线市场，可油可电的插混方案更契合家庭唯一用车的实际场景。',
      '价格结构上，15 万元以下新能源车型占比提升至 46%，比亚迪海鸥、五菱宏光 MINIEV 等入门级产品持续放量；30 万元以上高端市场则由理想、问界、蔚来等品牌主导。',
      '展望 2027 年，多家机构预计新能源渗透率有望冲击 65%，但价格战仍将持续，供应链成本控制与智能化体验将成为分水岭。'
    ]
  },
  {
    id: 'n2', cat: '新车', hot: true, date: '2026-12-09', author: '汽车仓库 · 新车组', read: 96500,
    title: '2027 款比亚迪汉 DM-i 实车曝光：续航 2000km，内饰大改',
    summary: '新款汉 DM-i 换装第五代 DM 系统，亏电油耗降至 3.8L/100km，综合续航突破 2000km，并首次引入三联屏座舱。',
    cover: 'linear-gradient(135deg,#2f5ee0,#0f4fa8)',
    body: [
      '我们从相关渠道获得了一组 2027 款比亚迪汉 DM-i 的实车谍照。新车基于 e 平台 3.0 Evo 打造，外观延续龙颜美学，但对前脸格栅与灯组进行了重新设计。',
      '动力是本次升级重点。新车搭载第五代 DM 技术，1.5T 发动机热效率提升至 46.06%，配合 200kW 驱动电机，亏电油耗低至 3.8L/100km，满油满电综合续航超过 2000km。',
      '内饰方面，新车首次采用 10.25 英寸仪表 + 15.6 英寸旋转中控 + 12.3 英寸副驾屏的三联屏布局，并换装电子怀挡，中央通道空间得到释放。',
      '据了解，新车预计于 2027 年一季度上市，起售价或维持在 17 万元区间，继续对标合资中型轿车。'
    ]
  },
  {
    id: 'n3', cat: '导购', hot: false, date: '2026-12-09', author: '汽车仓库 · 导购组', read: 74200,
    title: '20 万级家用 SUV 怎么选？四款热门车型横向对比',
    summary: '宋PLUS DM-i、问界 M7、小鹏 G6、途观 L，从空间、能耗、智驾、保值率四个维度给出选购建议。',
    cover: 'linear-gradient(135deg,#0a6c74,#25489b)',
    body: [
      '20 万元是家用 SUV 竞争最激烈的价格带。本次我们选取四款热度最高的车型，从家庭用户最关心的四个维度做横向对比。',
      '空间上，问界 M7 以 5020mm 车长和 2820mm 轴距领先，第二排腿部空间接近 1 米；宋PLUS DM-i 尺寸最小但后排地台纯平，实际乘坐体验不落下风。',
      '能耗方面，插混与增程车型在无桩场景下优势明显。实测亏电油耗：宋PLUS DM-i 4.6L/100km，问界 M7 6.8L/100km；纯电的小鹏 G6 城市通勤成本最低，但长途需规划补能。',
      '智驾是分水岭。问界 M7 搭载华为 ADS，城市 NOA 可用范围最广；小鹏 G6 的 XNGP 次之；两款合资/自主燃油车仅提供 L2 基础辅助。',
      '保值率上，途观 L 与宋PLUS DM-i 三年保值率分别为 58% 和 55%，新势力品牌普遍在 45%-50% 区间。综合来看：有家充、重智驾选 G6；无桩、重空间选 M7；预算敏感选宋PLUS。'
    ]
  },
  {
    id: 'n4', cat: '技术', hot: false, date: '2026-12-08', author: '汽车仓库 · 技术组', read: 58900,
    title: '800V 高压平台普及加速，充电 10 分钟补能 400km 成标配',
    summary: '2026 年上市的新车型中，超过 30 款搭载 800V 架构，超充网络建设进入白热化阶段。',
    cover: 'linear-gradient(135deg,#5b3cc4,#25489b)',
    body: [
      '800V 高压平台正从高端车型下放至 20 万元级市场。据不完全统计，2026 年国内上市的新车型中已有超过 30 款采用 800V 架构。',
      '高压平台的核心价值在于补能效率。以峰值 500kW 的超充桩为例，支持 5C 充电的车型可在 10 分钟内补充约 400km 续航，接近燃油车加油体验。',
      '不过，超充网络的密度仍是瓶颈。目前全国 480kW 以上超充桩约 3.2 万根，主要集中在高速服务区与一二线城市核心商圈。',
      '业内预计，随着碳化硅器件成本下降，2027 年 800V 将成为 15 万元以上纯电车型的准入门槛。'
    ]
  },
  {
    id: 'n5', cat: '用车', hot: false, date: '2026-12-07', author: '汽车仓库 · 用车组', read: 43600,
    title: '冬季续航打几折？8 款纯电车型 -10℃ 实测榜单',
    summary: '我们在张家口对 8 款热门纯电车型进行了低温续航测试，最好成绩达成率 71.3%，最差仅 52.8%。',
    cover: 'linear-gradient(135deg,#00a0a8,#0a6c74)',
    body: [
      '低温续航衰减是北方用户最关心的问题。本次测试环境温度为 -10℃ 至 -6℃，车辆统一设置为 23℃ 自动空调、标准驾驶模式。',
      '测试结果显示，搭载热泵空调的车型平均续航达成率为 66.4%，未搭载热泵的车型仅为 55.1%。其中 Model Y 长续航版以 71.3% 的达成率排名第一。',
      '除热泵外，电池预热策略也显著影响成绩。支持导航联动预热的车型，在出发前 30 分钟即可将电池温度提升至最佳工作区间。',
      '给北方用户的建议：优先选择带热泵空调的版本；冬季尽量使用座椅加热替代空调暖风；长途出行前用 App 远程预热电池。'
    ]
  },
  {
    id: 'n6', cat: '行业', hot: false, date: '2026-12-06', author: '汽车仓库 · 行业组', read: 39100,
    title: '价格战降温？多家车企宣布 2027 年起收缩终端优惠',
    summary: '在经历连续三年的高强度价格竞争后，部分头部品牌开始调整策略，转向价值竞争与渠道效率提升。',
    cover: 'linear-gradient(135deg,#c8102e,#8f0c26)',
    body: [
      '持续三年的价格战正在出现松动迹象。近期多家车企在经销商大会上释放信号，计划自 2027 年起收缩终端现金优惠，转而通过配置升级与金融方案维持竞争力。',
      '背后原因是利润压力。行业数据显示，2026 年前三季度国内汽车行业平均利润率降至 4.1%，多家新势力仍处于亏损状态。',
      '不过分析人士认为，短期内价格战难以真正停止。产能过剩与新品密集投放仍将压制价格，更可能的形式是"明稳暗降"，即官方指导价稳定、终端优惠以置换补贴等形式存在。'
    ]
  }
];

/* 每篇资讯的核心数据（用于正文中的数据图块） */
AH.figures = {
  n1: { v: '58.3%', l: '11 月新能源渗透率' },
  n2: { v: '2,000km', l: '满油满电综合续航' },
  n3: { v: '4 款', l: '20 万级热门 SUV 横评' },
  n4: { v: '400km', l: '充电 10 分钟补能' },
  n5: { v: '71.3%', l: '最佳低温续航达成率' },
  n6: { v: '4.1%', l: '行业平均利润率' }
};
AH.news.forEach(function (n: any) { n.fig = AH.figures[n.id] || { v: '—', l: '数据示例' }; });

AH.reviews = [
  { user: '北方老王', avatar: '#25489b', model: 'han-dmi', score: 5, date: '2026-12-05', title: '开了 8000 公里，这车真香',
    content: '提车三个月，主要市区通勤偶尔跑长途。亏电油耗实测 4.2L，比我原来的日系车还省。后排空间大，父母坐着舒服。唯一吐槽是车机偶尔卡顿。', likes: 328, tags: ['油耗满意', '空间大', '车机一般'] },
  { user: 'Lily_Studio', avatar: '#c8102e', model: 'model-y', score: 4, date: '2026-12-03', title: '智能驾驶是真好用，悬挂偏硬',
    content: '每天通勤 40 公里，高速基本全程 NOA，脚真的放松很多。超充网络也确实方便。缺点是过减速带有点颠，内饰塑料感强。', likes: 256, tags: ['智驾好用', '悬挂偏硬', '补能方便'] },
  { user: '奶爸小陈', avatar: '#0a6c74', model: 'li-l7', score: 5, date: '2026-11-28', title: '两个娃的家庭，L7 就是答案',
    content: '后排装两个安全座椅还有富余，空气悬架过烂路很稳。增程没有续航焦虑，市区纯电跑 170km 够用一周。唯一是车太大，老小区停车费劲。', likes: 412, tags: ['空间满意', '乘坐舒适', '停车不便'] },
  { user: '跑长途的老李', avatar: '#8a6d3b', model: 'tank300', score: 5, date: '2026-11-22', title: '越野能力超出预期',
    content: '跑了一趟阿拉善，三把锁真的不是摆设。油耗确实高，市区 13L 左右，但买这车的人应该不在乎。内饰质感比想象中好。', likes: 187, tags: ['越野强', '油耗高', '内饰不错'] },
  { user: '通勤族阿May', avatar: '#00a0a8', model: 'seagull', score: 4, date: '2026-11-18', title: '7 万块的代步神器',
    content: '公司楼下充电桩两小时充满，一个月电费不到 100 块。车身小好停车。缺点是高速上风噪大，跑 100km/h 以上有点飘。', likes: 301, tags: ['用车成本低', '好停车', '高速一般'] },
  { user: '老司机张哥', avatar: '#0166b1', model: 'bmw-3', score: 5, date: '2026-11-12', title: '后驱的快乐，开过就懂',
    content: '转向手感是这级别最好的，过弯支撑很足。2.0T 动力够用，8AT 平顺。就是后排中间地台太高，坐三个人中间那位难受。', likes: 224, tags: ['操控好', '动力足', '后排地台高'] }
];

/* 工具方法 */
AH.getBrand = function (id: any) {
  return AH.brands.find(function (b: any) { return b.id === id; });
};
AH.getModel = function (id: any) {
  return AH.models.find(function (m: any) { return m.id === id; });
};
AH.brandModels = function (brandId: any) {
  return AH.models.filter(function (m: any) { return m.brand === brandId; });
};
AH.levels = ['轿车', 'SUV', 'MPV', '跑车'];
AH.energies = ['燃油', '纯电', '插混', '混动', '增程'];
AH.priceBands = [
  { label: '10 万以下', min: 0, max: 10 },
  { label: '10-15 万', min: 10, max: 15 },
  { label: '15-20 万', min: 15, max: 20 },
  { label: '20-30 万', min: 20, max: 30 },
  { label: '30-50 万', min: 30, max: 50 },
  { label: '50 万以上', min: 50, max: 9999 }
];

/* =========================================================
   全球古董车 · 藏品级汽车
   valueUsd：拍卖参考价（万美元）；produced：总产量
   ========================================================= */
AH.classics = [
  { id: 'c1', name: '布加迪 Type 57SC Atlantic', brand: 'Bugatti', maker: '布加迪', year: 1938, country: '法国', era: '1930s', body: 'coupe', color: '#1c2c5b', valueUsd: 4000, produced: 4, engine: '3.3L 机械增压直八', power: '200 hp', tags: ['战前经典', '全球仅 4 台', '铝制车身'],
    story: '由设计师 Jean Bugatti 亲自操刀， Riviera 蓝色铝制车身与外露的中央脊线成为汽车设计史上的图腾。全球仅制造 4 台，如今存世 2 台，被称为"行走的雕塑"。' },
  { id: 'c2', name: '法拉利 250 GTO', brand: 'Ferrari', maker: '法拉利', year: 1962, country: '意大利', era: '1960s', body: 'coupe', color: '#c8102e', valueUsd: 7000, produced: 36, engine: '3.0L V12', power: '300 hp', tags: ['拍卖纪录', '赛道血统', '限量 36 台'],
    story: '为 Group 3 赛事而生，在 1960 年代勒芒与 Targa Florio 赛场屡获佳绩。2018 年一台以约 7000 万美元成交，至今保持着最贵量产车的拍卖纪录。' },
  { id: 'c3', name: '奔驰 300SL 鸥翼', brand: 'Mercedes-Benz', maker: '梅赛德斯-奔驰', year: 1955, country: '德国', era: '1950s', body: 'coupe', color: '#b8912f', valueUsd: 150, produced: 1400, engine: '3.0L 直六', power: '215 hp', tags: ['鸥翼门', '柴油先驱', '经典 GT'],
    story: '源自 W194 赛车，为追求轻量化采用管状车架，车门只能向上开启。它是世界上第一款采用汽油直喷的量产车，鸥翼造型成为品牌最经典的符号之一。' },
  { id: 'c4', name: '捷豹 E-Type Series 1', brand: 'Jaguar', maker: '捷豹', year: 1961, country: '英国', era: '1960s', body: 'coupe', color: '#0f6e5b', valueUsd: 18, produced: 7200, engine: '3.8L 直六', power: '265 hp', tags: ['英伦美学', '前卫设计', '长尾赛车'],
    story: '恩佐·法拉利曾称它是"史上最漂亮的汽车"。空气动力学车身、四轮独立悬挂与 240km/h 极速，让它在 1960 年代成为性能与美学的双重标杆。' },
  { id: 'c5', name: '兰博基尼 Miura P400', brand: 'Lamborghini', maker: '兰博基尼', year: 1967, country: '意大利', era: '1960s', body: 'coupe', color: '#e0a21b', valueUsd: 220, produced: 275, engine: '3.9L V12', power: '350 hp', tags: ['中置引擎开创者', '楔形设计'],
    story: '第一款把 V12 发动机横置在驾驶舱后方的量产公路车，奠定了此后半个世纪超跑的基本布局。 Marcello Gandini 设计的低矮楔形车身至今仍被视为完美比例。' },
  { id: 'c6', name: '保时捷 917K', brand: 'Porsche', maker: '保时捷', year: 1970, country: '德国', era: '1970s', body: 'coupe', color: '#c8102e', valueUsd: 1400, produced: 25, engine: '4.5L 水平对置十二缸', power: '600 hp', tags: ['勒芒冠军', '赛车传奇', '风冷巨兽'],
    story: '为勒芒 24 小时耐力赛打造，1970 与 1971 年连续夺冠，并在 1971 年创下至今未被打破的 5333 公里赛程纪录。短尾 K 版是为蒙扎与斯帕高速弯设计的经典形态。' },
  { id: 'c7', name: '谢尔比 AC Cobra 427', brand: 'Shelby', maker: '谢尔比', year: 1965, country: '美国', era: '1960s', body: 'coupe', color: '#1d5fa8', valueUsd: 250, produced: 310, engine: '7.0L V8', power: '425 hp', tags: ['大排量', '英美混血', '赛道猛兽'],
    story: '英国 AC 的轻量铝制车身装上福特 427 大缸体 V8，诞生出最暴躁的 1960 年代跑车之一。0-100km/h 不到 4 秒，在当年属于航空级性能。' },
  { id: 'c8', name: '阿斯顿·马丁 DB5', brand: 'Aston Martin', maker: '阿斯顿·马丁', year: 1963, country: '英国', era: '1960s', body: 'coupe', color: '#6e7479', valueUsd: 150, produced: 1023, engine: '4.0L 直六', power: '282 hp', tags: ['007 座驾', '英伦绅士', '手工打造'],
    story: '因为《007》系列成为全球知名度最高的古董车。铝制车身、四速手动变速箱与优雅的侧通风口，是 1960 年代英伦 GT 的典范。' },
  { id: 'c9', name: '阿尔法·罗密欧 33 Stradale', brand: 'Alfa Romeo', maker: '阿尔法·罗密欧', year: 1967, country: '意大利', era: '1960s', body: 'coupe', color: '#d9402a', valueUsd: 2000, produced: 18, engine: '2.0L V8', power: '230 hp', tags: ['限量 18 台', '中置 V8', '设计巅峰'],
    story: '由 Type 33 赛车衍生而来的公路版，全球仅 18 台。蝴蝶门、全铝空间框架与极致紧凑的座舱，被许多设计师视为史上最完美的车身比例。' },
  { id: 'c10', name: '劳斯莱斯 Phantom I', brand: 'Rolls-Royce', maker: '劳斯莱斯', year: 1929, country: '英国', era: '1930s', body: 'mpv', color: '#1a2b4a', valueUsd: 35, produced: 2500, engine: '7.7L 直六', power: '108 hp', tags: ['战前豪华', '手工定制', '老爷车代表'],
    story: ' SILVER Ghost 的继任者，搭载 7.7 升直六发动机，以近乎静音的行驶质感定义了"豪华汽车"的标准。绝大多数车身由客户指定车身厂单独打造，几乎每台都独一无二。' },
  { id: 'c11', name: '雪佛兰 Corvette C1', brand: 'Chevrolet', maker: '雪佛兰', year: 1957, country: '美国', era: '1950s', body: 'coupe', color: '#c8102e', valueUsd: 12, produced: 6200, engine: '4.7L V8', power: '270 hp', tags: ['美国国民跑车', '玻璃纤维车身', '双顶置凸轮'],
    story: '第一代 Corvette 的巅峰年份，首次提供燃油喷射 V8 与四速手动变速箱。玻璃纤维车身让它在美国车普遍笨重的年代显得格外轻盈。' },
  { id: 'c12', name: '丰田 2000GT', brand: 'Toyota', maker: '丰田', year: 1967, country: '日本', era: '1960s', body: 'coupe', color: '#d8cfae', valueUsd: 120, produced: 351, engine: '2.0L 直六', power: '150 hp', tags: ['日本国宝', '限量 351 台', '007 出镜'],
    story: '与雅马哈联合开发，铝合金车身与双顶置凸轮轴直六发动机让它极速达到 220km/h。它在《007： You Only Live Twice》中登场，是日本汽车工业走向世界的里程碑。' },
  { id: 'c13', name: '玛莎拉蒂 Ghibli', brand: 'Maserati', maker: '玛莎拉蒂', year: 1967, country: '意大利', era: '1960s', body: 'coupe', color: '#2e6f5b', valueUsd: 40, produced: 820, engine: '4.7L V8', power: '330 hp', tags: ['意式 GT', 'V8 声浪', '经典四灯'],
    story: 'Vignale 设计的四圆灯前脸与流畅的溜背线条，让它成为 1960 年代最优雅的意大利 GT 之一。V8 发动机源自赛车项目，声浪极具辨识度。' },
  { id: 'c14', name: '宝马 507', brand: 'BMW', maker: '宝马', year: 1957, country: '德国', era: '1950s', body: 'coupe', color: '#d8d4c8', valueUsd: 30, produced: 252, engine: '3.2L V8', power: '150 hp', tags: ['战后复兴', '限量 252 台', '铝制车身'],
    story: '在宝马最困难的时期诞生，小巧的 V8 与轻量化铝制车身让它成为 1950 年代最具驾驶乐趣的豪华跑车之一，也是品牌重型机车的起点。' }
];

/* =========================================================
   全球现代超跑 /  hypercar
   price：国内参考价（万元人民币）；accel：0-100km/h 秒数
   ========================================================= */
AH.supercars = [
  { id: 's1', name: '布加迪 Chiron Sport', brand: 'Bugatti', maker: '布加迪', year: 2016, country: '法国', energy: '燃油', body: 'coupe', color: '#1a3b8f', price: 2600, power: 1500, accel: 2.4, top: 420, limited: 500, tags: ['W16 四涡轮', '极速 420', '手工奢华'] },
  { id: 's2', name: '法拉利 LaFerrari', brand: 'Ferrari', maker: '法拉利', year: 2013, country: '意大利', energy: '混动', body: 'coupe', color: '#c8102e', price: 2600, power: 963, accel: 2.6, top: 350, limited: 499, tags: ['HY-KERS', '自然吸气 V12', '限量 499'] },
  { id: 's3', name: '迈凯伦 P1', brand: 'McLaren', maker: '迈凯伦', year: 2013, country: '英国', energy: '混动', body: 'coupe', color: '#e7761a', price: 1900, power: 903, accel: 2.8, top: 350, limited: 375, tags: ['三代混动超跑', '赛道focused', '限量 375'] },
  { id: 's4', name: '保时捷 911 GT3 RS', brand: 'Porsche', maker: '保时捷', year: 2022, country: '德国', energy: '燃油', body: 'coupe', color: '#2a9c6b', price: 230, power: 518, accel: 3.0, top: 312, limited: 0, tags: ['自吸高转', '赛道空调', 'DRS 尾翼'] },
  { id: 's5', name: '兰博基尼 Aventador SVJ', brand: 'Lamborghini', maker: '兰博基尼', year: 2018, country: '意大利', energy: '燃油', body: 'coupe', color: '#d4ae24', price: 750, power: 759, accel: 2.8, top: 350, limited: 900, tags: ['V12 自吸', '纽北纪录', 'ALA 空力'] },
  { id: 's6', name: '科尼赛克 Jesko Absolut', brand: 'Koenigsegg', maker: '科尼赛克', year: 2021, country: '瑞典', energy: '燃油', body: 'coupe', color: '#1c1f26', price: 2500, power: 1600, accel: 2.5, top: 480, limited: 125, tags: ['理论极速 480', 'LST 变速箱', '碳纤维底盘'] },
  { id: 's7', name: '帕加尼 Huayra R', brand: 'Pagani', maker: '帕加尼', year: 2021, country: '意大利', energy: '燃油', body: 'coupe', color: '#b08a3c', price: 2800, power: 850, accel: 2.8, top: 350, limited: 30, tags: ['纯赛道', 'AMG V12', '限量 30'] },
  { id: 's8', name: '阿斯顿·马丁 Valkyrie', brand: 'Aston Martin', maker: '阿斯顿·马丁', year: 2022, country: '英国', energy: '混动', body: 'coupe', color: '#2b5d8f', price: 2900, power: 1139, accel: 2.5, top: 360, limited: 150, tags: ['F1 技术下放', '碳纤维单体壳', '限量 150'] },
  { id: 's9', name: 'Rimac Nevera', brand: 'Rimac', maker: 'Rimac', year: 2021, country: '克罗地亚', energy: '纯电', body: 'coupe', color: '#0f6e8c', price: 2100, power: 1914, accel: 2.0, top: 412, limited: 150, tags: ['四电机', '1.97 秒破百', '1.4MWh 电池'] },
  { id: 's10', name: '路特斯 Evija', brand: 'Lotus', maker: '路特斯', year: 2022, country: '英国', energy: '纯电', body: 'coupe', color: '#c8a218', price: 2100, power: 1973, accel: 2.0, top: 350, limited: 130, tags: ['空气动力学', '四电机', '限量 130'] },
  { id: 's11', name: '法拉利 SF90 Stradale', brand: 'Ferrari', maker: '法拉利', year: 2019, country: '意大利', energy: '插混', body: 'coupe', color: '#d81e06', price: 560, power: 986, accel: 2.5, top: 340, limited: 0, tags: ['三电机四驱', '可纯电行驶', '量产旗舰'] },
  { id: 's12', name: '迈凯伦 720S', brand: 'McLaren', maker: '迈凯伦', year: 2017, country: '英国', energy: '燃油', body: 'coupe', color: '#e35d2b', price: 370, power: 720, accel: 2.9, top: 341, limited: 0, tags: ['日常超跑', '碳纤维单体壳', '性能均衡'] },
  { id: 's13', name: '兰博基尼 Revuelto', brand: 'Lamborghini', maker: '兰博基尼', year: 2023, country: '意大利', energy: '插混', body: 'coupe', color: '#3a7e4f', price: 870, power: 1001, accel: 2.5, top: 350, limited: 0, tags: ['V12 混动', '新世代旗舰', '纯电模式'] },
  { id: 's14', name: '梅赛德斯-AMG ONE', brand: 'Mercedes-AMG', maker: '梅赛德斯-AMG', year: 2022, country: '德国', energy: '混动', body: 'coupe', color: '#9aa1ac', price: 2300, power: 1049, accel: 2.6, top: 352, limited: 275, tags: ['F1 动力单元', '可上牌赛车', '限量 275'] }
];

/* =========================================================
   二手车市场 · 在售车源
   price：售价（万元）；newPrice：新车指导价（万元）
   ========================================================= */
AH.usedCars = [
  { id: 'u1', modelId: 'han-dmi', title: '2024款 汉 DM-i 尊贵型', year: 2024, mileage: 2.1, price: 13.8, newPrice: 21.98, city: '北京', grade: '准新车', certified: true, dealer: '北京中升之星二手车', color: '#2f5ee0', tags: ['一手车', '全程 4S 保养', '可分期'] },
  { id: 'u2', modelId: 'model-y', title: '2023款 Model Y 长续航版', year: 2023, mileage: 3.2, price: 22.5, newPrice: 34.39, city: '上海', grade: '精品', certified: true, dealer: '上海车易行', color: '#c8102e', tags: ['原厂质保', '无事故', '支持置换'] },
  { id: 'u3', modelId: 'camry', title: '2022款 凯美瑞 2.5G 豪华版', year: 2022, mileage: 4.8, price: 12.6, newPrice: 21.98, city: '广州', grade: '精品', certified: true, dealer: '广汽丰田认证二手车', color: '#c01523', tags: ['一手车', '保养记录完整', '包过户'] },
  { id: 'u4', modelId: 'bmw-3', title: '2023款 宝马3系 325Li M运动', year: 2023, mileage: 2.9, price: 24.8, newPrice: 35.99, city: '深圳', grade: '准新车', certified: true, dealer: '深圳宝源行', color: '#0166b1', tags: ['原厂延保', '无出险', '可检测'] },
  { id: 'u5', modelId: 'benz-c', title: '2021款 奔驰C级 C260L 运动版', year: 2021, mileage: 5.6, price: 20.9, newPrice: 34.68, city: '杭州', grade: '良好', certified: false, dealer: '杭州德系名车汇', color: '#1b1b1b', tags: ['价格可谈', '支持按揭', '现车'] },
  { id: 'u6', modelId: 'm7', title: '2024款 问界 M7 智驾版', year: 2024, mileage: 1.6, price: 21.8, newPrice: 30.98, city: '成都', grade: '准新车', certified: true, dealer: '成都赛力斯体验中心', color: '#5b3cc4', tags: ['准新', 'L2+ 智驾', '三电质保'] },
  { id: 'u7', modelId: 'li-l7', title: '2022款 理想 L7 Max', year: 2022, mileage: 3.4, price: 26.5, newPrice: 37.98, city: '北京', grade: '精品', certified: true, dealer: '理想认证二手车', color: '#0a6c74', tags: ['空气悬架', '六座可选', '一手车'] },
  { id: 'u8', modelId: 'a6l', title: '2023款 奥迪 A6L 45TFSI', year: 2023, mileage: 3.8, price: 32.8, newPrice: 48.68, city: '上海', grade: '精品', certified: true, dealer: '上海永达奥迪', color: '#8f0c26', tags: ['商务座驾', '无事故', '包过户'] },
  { id: 'u9', modelId: 'p911', title: '2020款 保时捷 911 Carrera', year: 2020, mileage: 4.2, price: 98.0, newPrice: 131.8, city: '广州', grade: '精品', certified: false, dealer: '广州超跑名家', color: '#b12b28', tags: ['原厂选配丰富', '无事故', '可第三方检测'] },
  { id: 'u10', modelId: 'g6', title: '2023款 小鹏 G6 580 长续航', year: 2023, mileage: 2.2, price: 15.6, newPrice: 24.69, city: '深圳', grade: '准新车', certified: true, dealer: '小鹏官方认证', color: '#00a6b5', tags: ['800V 快充', '三电质保', '一手车'] },
  { id: 'u11', modelId: 'es6', title: '2022款 蔚来 ES6 75kWh', year: 2022, mileage: 4.1, price: 22.8, newPrice: 35.8, city: '杭州', grade: '良好', certified: true, dealer: '蔚来官方二手车', color: '#00a0a8', tags: ['可换电', '整车质保', '无事故'] },
  { id: 'u12', modelId: 'highlander', title: '2021款 汉兰达 2.5L 混动', year: 2021, mileage: 6.3, price: 24.6, newPrice: 32.88, city: '成都', grade: '良好', certified: false, dealer: '成都丰田二手车中心', color: '#a81622', tags: ['七座', '混动省油', '价格可谈'] },
  { id: 'u13', modelId: 'seagull', title: '2024款 海鸥 飞翔版', year: 2024, mileage: 0.8, price: 5.9, newPrice: 8.98, city: '武汉', grade: '准新车', certified: true, dealer: '比亚迪精诚二手车', color: '#2b7fe0', tags: ['代步神器', '原厂质保', '一手车'] },
  { id: 'u14', modelId: 'tiguan-l', title: '2022款 途观L 330TSI 豪华版', year: 2022, mileage: 5.2, price: 14.8, newPrice: 24.68, city: '北京', grade: '精品', certified: true, dealer: '北京上汽大众二手车', color: '#1553a8', tags: ['德系品质', '无出险', '可分期'] },
  { id: 'u15', modelId: 'tank300', title: '2022款 坦克300 越野版', year: 2022, mileage: 3.7, price: 17.9, newPrice: 25.38, city: '重庆', grade: '精品', certified: false, dealer: '重庆越野车行', color: '#8a6d3b', tags: ['三把锁', '改装件齐全', '可检测'] },
  { id: 'u16', modelId: 'miniev', title: '2021款 宏光MINIEV 马卡龙', year: 2021, mileage: 2.4, price: 3.2, newPrice: 6.98, city: '西安', grade: '良好', certified: false, dealer: '西安新能源二手车', color: '#c8102e', tags: ['城市代步', '价格低', '现车'] },
  { id: 'u17', modelId: 'model-3', title: '2023款 Model 3 后驱版', year: 2023, mileage: 2.7, price: 19.8, newPrice: 27.19, city: '上海', grade: '精品', certified: true, dealer: '上海车易行', color: '#e0303f', tags: ['一手车', '无事故', '支持置换'] },
  { id: 'u18', modelId: 'song-plus', title: '2022款 宋PLUS DM-i 旗舰版', year: 2022, mileage: 4.4, price: 11.6, newPrice: 18.98, city: '广州', grade: '良好', certified: true, dealer: '比亚迪精诚二手车', color: '#1f6fd0', tags: ['可油可电', '三电质保', '包过户'] }
];

AH.classicEras = ['1930s', '1950s', '1960s', '1970s'];
AH.usedGrades = ['准新车', '精品', '良好'];
AH.getClassic = function (id: any) { return AH.classics.find(function (x: any) { return x.id === id; }); };
AH.getSuper = function (id: any) { return AH.supercars.find(function (x: any) { return x.id === id; }); };
AH.getLegend = function (id: any) { return AH.getClassic(id) || AH.getSuper(id); };
AH.getUsed = function (id: any) { return AH.usedCars.find(function (x: any) { return x.id === id; }); };

/* =========================================================
   典藏社区 · 讨论话题与研究专题（演示内容）
   ========================================================= */
AH.topicCats = ['古董车研究', '超跑技术', '技术档案', '拍卖观察', '修复日志', '赛事档案'];

AH.topics = [
  {
    id: 't1', cat: '古董车研究', title: '布加迪 Type 57SC Atlantic：仅存四台的战前神作',
    author: '车辙档案', color: '#5b3cc4', date: '2026-12-10', views: 28600, likes: 412, replies: 38, sticky: true, featured: true,
    summary: '铝制车身、中央脊梁与外露铆钉，让 Atlantic 成为战前汽车设计的孤例。四台之中两台下落不明，这也是它估价持续走高的原因。',
    body: [
      '1936 年问世的 Type 57SC Atlantic 只造了四台。让它在近九十年后仍被反复讨论的，不只是稀有度，而是让·布加迪把飞机工程的逻辑搬进了汽车：两片铝壳沿中央脊梁铆接，形成一条贯穿车顶与车尾的可见接缝。',
      '这台车搭载 3.3 升机械增压直列八缸，输出约 200 马力，在 1930 年代属于顶级性能。但真正让它区别于同期豪华车的是车身工艺——铝板在常温下手工敲打成型，几乎没有重复的曲面。',
      '四台中两台仍在私人手中，其中一台自 1971 年起就未再公开露面。对研究者而言，最大的难题不是参数，而是 provenance：每一次转手、每一次车身重做，都会改变它在收藏市场中的身份。'
    ], tags: ['布加迪', '战前经典', '车身工艺'], refId: 'c1'
  },
  {
    id: 't2', cat: '超跑技术', title: '为什么 911 GT3 仍坚持自吸，而同行都去涡轮了？',
    author: '红线区', color: '#b12b28', date: '2026-12-09', views: 19200, likes: 286, replies: 31, featured: true,
    summary: '从油门响应到赛道可预测性，自然吸气在 9000 转的线性输出仍是难以替代的驾驶质感。混动可以补扭矩，但补不了转速攀升的节奏。',
    body: [
      '当绝大多数超跑转向涡轮与混动，保时捷依然在 GT3 上保留 4.0 升自然吸气。这并非怀旧，而是对赛道驾驶需求的判断：扭矩曲线的可预测性，往往比峰值数字更重要。',
      '涡轮引擎在低转速提供了更强的推力，但排气能量的建立存在迟滞。自吸引擎的响应几乎与油门开度同步，出弯修正车身姿态时，这种线性会显著降低控制难度。',
      '混动系统确实能补足低速扭矩，但它带来的是另一套复杂的能量管理逻辑。对追求纯粹机械反馈的车主来说，重量与系统复杂度是必须付出的代价。'
    ], tags: ['保时捷', '自然吸气', '赛道'], refId: 's6'
  },
  {
    id: 't3', cat: '拍卖观察', title: '2026 春拍观察：古董车价格分层正在加剧',
    author: '锤下有声', color: '#c8102e', date: '2026-12-08', views: 14800, likes: 198, replies: 22, featured: true,
    summary: '顶级稀缺藏品与中端经典车的成交曲线正在分道扬镳。前者仍在刷新纪录，后者则越来越依赖完整的历史档案才能成交。',
    body: [
      '今年春拍最明显的信号，是价格带的撕裂。具备赛事履历或原始档案的顶级藏品依然竞争激烈，而车况尚可但来源模糊的中端车型，成交周期明显拉长。',
      '这背后是买家结构的变化：老一代收藏家更看重机械与情感，新一代买家则把 provenance 当成可验证的资产凭证。少了完整文件，车辆的估值折让可能达到两成以上。',
      '对准备入场的人而言，与其追逐热门型号，不如把预算优先分配给文件完整、零件原厂度高的车。这类车在下行周期里的流动性明显更好。'
    ], tags: ['拍卖', '市场趋势', 'provenance']
  },
  {
    id: 't4', cat: '修复日志', title: '一台 1967 年法拉利 330 GT 的五年修复记录',
    author: '扳手与漆', color: '#0a6c74', date: '2026-12-07', views: 11300, likes: 174, replies: 26,
    summary: '从拆解到重新上路，五年时间大部分花在了寻找原厂零件上。这篇记录整理了几处容易被忽视的修复陷阱。',
    body: [
      '这台 330 GT 刚接手时外观完整，但底盘编号附近的钣金有早期事故痕迹。修复的第一原则是先做记录：拆解前对每个焊点、每处原厂漆层拍照建档，后续判断才有依据。',
      '最大的挑战是悬挂衬套与化油器修理包。市面流通的复刻件尺寸偏差不小，最终通过海外车友会找到了库存原厂件。这部分等待占了整个工期的近一半。',
      '重新装配时我们选择保留原厂漆面，只在锈蚀区域做局部修复。如今看来这个决定是对的——在原厂漆越来越稀缺的市场里，保存比翻新更有价值。'
    ], tags: ['法拉利', '修复', '原厂件'], refId: 'c5'
  },
  {
    id: 't5', cat: '赛事档案', title: '勒芒 1971：那场只差 17 秒的世纪对决',
    author: '终点线', color: '#0166b1', date: '2026-12-06', views: 9800, likes: 143, replies: 12,
    summary: 'Porsche 917K 与 Ferrari 312PB 的对抗，是勒芒历史上最接近的一次。首届比赛的细节至今仍在被重新解读。',
    body: [
      '1971 年的勒芒被普遍视为最经典的一届：保时捷 917 与法拉利 312PB 在速度上几乎持平，最终差距只有几十秒。那场比赛也让人们意识到，耐力赛的胜负越来越取决于进站策略而非单纯的圈速。',
      '法拉利选择在首站后退出后续赛事，把资源转向其他赛道。这个决定让 917 的统治地位提前确立，也留下了一个至今仍被争论的问题：如果 312PB 继续参赛，结果会不同吗？'
    ], tags: ['勒芒', '917', '赛车史']
  },
  {
    id: 't6', cat: '古董车研究', title: '前轴与后轴之间：两岸古董车审美的差异',
    author: '海峡车谈', color: '#8a6d3b', date: '2026-12-05', views: 7600, likes: 98, replies: 17,
    summary: '欧洲收藏圈偏好原始状态与赛事履历，亚洲买家更看重品牌标识与展示效果。审美差异正在影响修复方向。',
    body: [
      '同一个车型，在欧洲和亚洲往往会得到完全不同的修复方案。欧洲车主倾向于保留使用痕迹，认为那是车辆历史的一部分；亚洲市场则更偏爱恢复到接近交车时的状态。',
      '这不是优劣之分，而是收藏文化路径不同。前者把车当档案，后者把车当作品。真正值得警惕的是为了迎合某一市场而过度修复，把不可再生的原始信息抹掉。'
    ], tags: ['收藏文化', '修复伦理']
  },
  {
    id: 't7', cat: '超跑技术', title: 'Countach 的楔形革命，五十年后还成立吗？',
    author: '楔形线', color: '#0f4fa8', date: '2026-12-04', views: 8900, likes: 156, replies: 19,
    summary: '低到极点的车头与几乎垂直的尾翼，在当年是纯粹的空气动力学表达。今天回看，它的视觉冲击力依然超过大多数现代超跑。',
    body: [
      '1971 年诞生的 Countach 并不是第一台楔形车，却是把这种造型推向极致的量产车。马塞洛·甘迪尼的设计几乎不考虑传统美学比例，而是直接服从于风洞与视觉张力。',
      '以今天的空气动力学标准看，它的下压力数据并不出色。但设计史的价值不在于参数最优，而在于它重新定义了超跑应该长什么样——后来的四分之一世纪都在回应这个轮廓。'
    ], tags: ['兰博基尼', '设计史'], refId: 's4'
  },
  {
    id: 't8', cat: '拍卖观察', title: '超跑新车与经典车的价格倒挂现象',
    author: '估值笔记', color: '#5b3cc4', date: '2026-12-03', views: 6700, likes: 84, replies: 14,
    summary: '部分限量新车的二手价跌破指导价，而同价位经典车仍在缓慢升值。资本正在重新定义什么是"稀缺"。',
    body: [
      '限量数字本身不再保证保值。当品牌把限量版当成常规产品线，稀缺性就被稀释了。反观那些产量本就不大、且无法复刻的经典车，价格反而更稳。',
      '真正的稀缺来自不可复制性：特定的 chassis、特定的赛事记录、特定的年代背景。这些无法靠订单簿创造。'
    ], tags: ['超跑', '保值率', '市场']
  },
  {
    id: 't9', cat: '技术档案', title: '化油器时代的隐藏机关：可变进气几何',
    author: '机械图解', color: '#1553a8', date: '2026-12-02', views: 5400, likes: 76, replies: 9,
    summary: '在现代可变气门普及之前，工程师用相当巧妙的机械结构解决了低扭与高转的矛盾。',
    body: [
      '在电子控制出现之前，要让引擎兼顾低速扭矩和高转功率，只能依靠纯机械手段。可变进气歧管长度、双化油器分级开启，都是那个年代的答案。',
      '这些结构的精妙之处在于它们不需要任何传感器，完全依靠转速带来的气流变化自行切换。理解了这一点，才能理解为什么老车在特定转速区间会有如此鲜明的性格。'
    ], tags: ['化油器', '发动机', '机械结构']
  },
  {
    id: 't10', cat: '修复日志', title: '原厂漆还是重喷？修复中最争议的决定',
    author: '漆面档案', color: '#b31704', date: '2026-12-01', views: 7100, likes: 112, replies: 28,
    summary: '保留原厂漆意味着接受瑕疵，重喷则意味着抹去一部分历史。这个选择没有标准答案，但有判断依据。',
    body: [
      '判断标准其实很清晰：如果漆面下方是原始钣金且没有腐蚀，保留的价值远高于重喷。收藏市场对"原厂漆"的认定越来越严格，一次全套重喷可能让车辆失去进入顶级拍卖的资格。',
      '但如果漆面已经出现起泡或底层锈蚀，继续保留反而会加速损伤。这种情况下，局部修复并完整记录工艺，是更负责任的做法。'
    ], tags: ['修复', '原厂漆', '拍卖']
  },
  {
    id: 't11', cat: '超跑技术', title: '电动超跑的声浪焦虑：模拟声浪是妥协吗？',
    author: '分贝研究', color: '#00a6b5', date: '2026-11-30', views: 8300, likes: 131, replies: 33,
    summary: '加速性能不再是瓶颈之后，声音成了电动超跑最难解决的感官问题。模拟声浪究竟是欺骗还是一种新的设计语言？',
    body: [
      '电动超跑的加速已经快到需要重新定义"快"的意义，但驾驶体验并不只由数字构成。声浪是驾驶者与机械之间最直接的反馈通道，安静带来的失落感是真实的。',
      '合成声浪如果能与油门、速度、负载实时关联，它就不是伪装，而是一种新的反馈设计。问题在于目前多数系统的调校过于戏剧化，反而失去了真实机械声的动态细节。'
    ], tags: ['电动超跑', 'NVH', '驾驶感受']
  },
  {
    id: 't12', cat: '古董车研究', title: '用有限预算开始经典车收藏的三条建议',
    author: '入门手册', color: '#2f5ee0', date: '2026-11-29', views: 6200, likes: 89, replies: 15,
    summary: '不要先买最想买的车，先买最容易维护的车。零件的可获得性，往往比车型光环更能决定你能否长期拥有它。',
    body: [
      '第一条建议是查零件目录，而不是查拍卖价。一台零件供应稳定的普通车型，能让你在几年内真正理解老车；一台稀缺车型则可能让你在等待零件中耗尽热情。',
      '第二条是先加入车主俱乐部。论坛里的技术帖往往比维修手册更有用，而且能让你在买车前就看到这个车型的真实故障清单。',
      '第三条是预留充分的整备预算。购入价只是开始，刹车、悬挂、电气系统的整备费用很容易达到车价的三成。'
    ], tags: ['入门', '收藏建议', '养护']
  },
  {
    id: 't13', cat: '赛事档案', title: '从气流到地面效应：F1 技术如何下放到公路车',
    author: '风洞笔记', color: '#1b4f9c', date: '2026-11-28', views: 5800, likes: 92, replies: 11,
    summary: '扩散器、文丘里通道、主动尾翼——这些赛车术语正在进入量产超跑的说明书，但工程目标并不完全相同。',
    body: [
      '赛车追求的是极限工况下的下压力，公路车则必须在日常速度与热管理之间妥协。直接照搬赛车空气动力学，往往导致使用体验变差。',
      '真正成功的下放是重新设计而非复制：把文丘里通道的效率和可接受的离地间隙结合起来，把主动尾翼的逻辑简化为少数几个可靠的工作模式。'
    ], tags: ['F1', '空气动力学', '量产车']
  },
  {
    id: 't14', cat: '古董车研究', title: '目录里的注脚：那些改变赛车规则的量产车',
    author: '规则书', color: '#8f0c26', date: '2026-11-27', views: 4900, likes: 71, replies: 8,
    summary: ' homologation 车型存在的意义，是让一台赛车有合法的公路身份。它们中的许多成了今天最抢手的收藏品。',
    body: [
      '为了参加某些组别，制造商必须生产一定数量的公路版车型。这个看似行政性的要求，催生了一批最极端的公路车：它们本质上是能挂牌的赛车。',
      '理解 homologation 的历史，能解释为什么某些看起来并不精致的车型会在拍卖会上卖出高价——它们承载的是一段规则的博弈史。'
    ], tags: ['homologation', '赛车规则', '收藏']
  },
  {
    id: 't15', cat: '技术档案', title: '碳纤维单体壳：从 F1 座舱到量产超跑',
    author: '材料笔记', color: '#1553a8', date: '2026-12-11', views: 6400, likes: 104, replies: 17,
    summary: '单体壳不是把碳纤维铺得更厚，而是让车身本身成为承力结构。看过 F1 的碰撞回溯，才能理解它在超跑上的真正价值。',
    body: [
      '碳纤维单体壳的核心不是材料，而是结构逻辑：把驾驶舱做成一个连续的受力壳体，悬挂、引擎与座椅都直接或间接固定在它上面。传统的车架则依赖独立的管状结构承载。',
      'F1 在 1980 年代把单体壳推向成熟，随后迈凯伦 F1、Enzo 等量产车把它带入公路。对收藏者来说，判断一台车的单体壳是否完好，往往比外观漆面重要得多——它几乎无法修复，也无法替换。',
      '讨论时最容易被忽略的是维修边界：单体壳上的钻孔、锚点与局部分层，都会影响后续的结构认证。技术档案的价值，正在于把这些不可见的约束记录下来。'
    ], tags: ['碳纤维', '单体壳', '结构工程']
  },
  {
    id: 't16', cat: '超跑技术', title: '轻量化回归：为什么马力不再是唯一答案',
    author: '红线区', color: '#b12b28', date: '2026-11-26', views: 8100, likes: 137, replies: 24,
    summary: '当功率逼近物理极限，减重成了更有效的性能杠杆。从 918 Spyder 到现代 hypercar，工程重心正在悄悄转向质量与热管理。',
    body: [
      '过去二十年，超跑性能的增长很大一部分来自涡轮与混动带来的功率提升。但当输出达到一千马力级别，继续堆马力的边际收益迅速下降，重量、轮胎与热管理成了新的瓶颈。',
      '轻量化不是简单换轻材料，而是系统级的取舍：更细的线束、更薄的玻璃、简化的隔音、重新设计的副车架，每一项都要回到整车刚性与耐久性上验证。',
      '对技术发烧友来说，这一轮变化很有意思——它让工程重新回到约束条件下的问题解决，而不是参数的军备竞赛。'
    ], tags: ['轻量化', 'hypercar', '工程取舍']
  }
];

AH.replies = [
  { id: 'r1', topicId: 't1', author: '铝皮匠心', color: '#0166b1', date: '2026-12-10 14:22', content: '中央脊梁那道铆接缝确实是最迷人的细节。补充一点：现存两台的状态差异很大，其中一台在 1980 年代做过一次彻底的车身重建，严格说已经不是原始铝壳了。', likes: 38 },
  { id: 'r2', topicId: 't1', author: '档案管理员', color: '#8a6d3b', date: '2026-12-10 16:05', content: 'provenance 的部分写得很好。对于战前车，"连续性"比"原厂度"更关键——只要转手记录完整，即使做过修复，市场依然认。', likes: 24 },
  { id: 'r3', topicId: 't1', author: '老车新知', color: '#0a6c74', date: '2026-12-11 09:31', content: '一直好奇那台失踪的车是否还存在。有没有研究过它最后登记的地址？', likes: 7 },
  { id: 'r4', topicId: 't2', author: '红线区', color: '#b12b28', date: '2026-12-09 11:40', content: '补充一个视角：GT3 的客户群很大一部分是赛道日玩家，对他们来说维护成本和可预测性比零百成绩重要得多。这决定了保时捷的产品逻辑。', likes: 45 },
  { id: 'r5', topicId: 't2', author: '混动观察', color: '#5b3cc4', date: '2026-12-09 13:18', content: '不过 992 GT3 也用了后轮转向和主动悬架，机械纯粹性其实也是相对的。', likes: 19 },
  { id: 'r6', topicId: 't4', author: '扳手与漆', color: '#0a6c74', date: '2026-12-07 18:02', content: '关于零件：建议把每次找到替代件的型号和适配情况都记下来，三年后回头看能省大量时间。', likes: 31 },
  { id: 'r7', topicId: 't4', author: 'V12 爱好者', color: '#1553a8', date: '2026-12-08 08:44', content: '保留原厂漆的决定非常正确。现在评估时漆面厚度检测几乎是第一道门槛。', likes: 16 },
  { id: 'r8', topicId: 't10', author: '锤下有声', color: '#c8102e', date: '2026-12-01 20:15', content: '拍卖行的经验是：有完整修复记录的重喷车，成交价未必低于保留原厂漆但来源不清的车。记录本身就是价值。', likes: 27 }
];

AH.researches = [
  {
    id: 'res1', title: '法拉利 250 GTO：赛车血统与拍卖神话', era: '1960s', country: '意大利', type: '车型研究',
    author: '车辙档案', date: '2026-11-20', read: 32000, cover: 'linear-gradient(135deg,#6d1119,#c8102e)',
    summary: '36 台产量、三届勒芒组别冠军、以及如今八位数美元的成交价。拆解 GTO 从竞赛工具到收藏标杆的完整路径。',
    points: [' homologation 背景与 1962 年规则变化', '三台原型车与后续 33 台的差异', '成交纪录背后的 provenance 构成'],
    body: ['250 GTO 的神话不是一夜间建立的。它诞生于 FIA 对 GT 组别的规则调整，法拉利必须用 100 台公路车换取参赛资格，最终只完成了约 36 台。', '竞赛成绩奠定了它的地位，但真正让价格在二十一世纪起飞的，是极度有限的供给与每件藏品清晰可查的病史。']
  },
  {
    id: 'res2', title: '保时捷 917：勒芒的终极武器', era: '1970s', country: '德国', type: '赛事档案',
    author: '终点线', date: '2026-11-18', read: 27400, cover: 'linear-gradient(135deg,#123f8a,#e63212)',
    summary: '从 1969 年的操控困境到 1971 年的全面统治，917 的故事是工程团队如何把 500 马力变得可控的经典案例。',
    points: ['全铝管状车架与镁合金部件的轻量化', '长尾版对极速与稳定性的取舍', '1971 年冠军车的技术状态复原'],
    body: ['917 最初并不好开。早期版本在高速下极易甩尾，直到车队调整了悬挂几何与尾部造型，才把巨大的动力转化为稳定的圈速。', '它也是赛车工程转向系统化的转折点：风洞、材料与可靠性工程第一次被同时推向极限。']
  },
  {
    id: 'res3', title: '迈凯伦 F1：三人座的速度哲学', era: '1990s', country: '英国', type: '技术档案',
    author: '机械图解', date: '2026-11-15', read: 21900, cover: 'linear-gradient(135deg,#0a6c74,#00a6b5)',
    summary: '驾驶座居中、三座布局、6.1 升 V12。在涡轮与混动成为主流之前，F1 用最直接的机械方案定义了"驾驶者之车"。',
    points: ['居中驾驶位对视野与重心的影响', '碳纤维单体壳在量产车上的早期应用', '为什么它没有配备任何电子辅助'],
    body: ['迈凯伦 F1 的设计目标只有一个：让驾驶者获得最接近赛车的感受。居中座位并非噱头，它让驾驶者的视线落在车辆中轴线上，对判断车宽和弯心极其有利。', '全车几乎没有任何驾驶辅助系统。这种克制在今天看来近乎极端，却也让它成为机械时代最具代表性的作品之一。']
  },
  {
    id: 'res4', title: '布加迪 EB110 与 Veyron：两个时代的极点', era: '1990s', country: '法国', type: '技术档案',
    author: '红线区', date: '2026-11-12', read: 18600, cover: 'linear-gradient(135deg,#5b3cc4,#b12b28)',
    summary: '同样追求极致极速，一个出自手工复兴的执念，一个诞生于集团化的工程体系。两台车的差异，映射了超跑工业的变迁。',
    points: ['四涡轮 V12 与 W16 的技术路线对比', '车身材料与空气动力学方案的演进', '品牌所有权更迭对产品的影响'],
    body: ['EB110 是布加迪品牌复兴的产物，带着浓厚的手工与理想主义色彩；Veyron 则是大众集团工程能力的集中展示，目标明确到近乎冷酷。', '两车都实现了当时的极速纪录，但它们代表的生产逻辑截然不同——这正是研究超跑工业史时最有价值的对照样本。']
  },
  {
    id: 'res5', title: '捷豹 E-Type：莱文斯的设计遗产', era: '1960s', country: '英国', type: '设计研究',
    author: '楔形线', date: '2026-11-10', read: 17300, cover: 'linear-gradient(135deg,#1553a8,#00a6b5)',
    summary: '从航空工业走出的空气动力学家，如何把流线型语言带进量产跑车，并影响了此后半个世纪的车身设计。',
    points: ['空气动力学研究在公路车上的首次系统化应用', '长引擎盖与座舱比例的来源', 'Series 1 与后续版本的设计妥协'],
    body: ['E-Type 的造型并非纯艺术直觉，而是 Malcolm Sayer 在航空领域积累的流线型研究直接转化的结果。车身曲面的每一段都服务于气流，而非单纯的视觉装饰。', '这也解释了为什么它在静止状态下依然充满速度感——它的形状本来就是为空气而生的。']
  },
  {
    id: 'res6', title: '兰博基尼 Miura：中置引擎的量产革命', era: '1960s', country: '意大利', type: '技术档案',
    author: '机械图解', date: '2026-11-08', read: 16800, cover: 'linear-gradient(135deg,#0f4fa8,#c8102e)',
    summary: '把 V12 横置于驾驶座之后，这个决定改写了超跑的布局范式。 Miura 的工程方案至今仍是教科书级别的案例。',
    points: ['横置 V12 与变速箱集成的空间方案', '车重分布与操控特性的变化', '对后续中置超跑的直接影响'],
    body: ['Miura 之前，高性能跑车几乎都采用前置引擎。把沉重的 V12 移到座舱后方，意味着整个车身比例与重量分布都要重新设计。', '工程师最终选择了横置布局，把引擎和变速箱做成一体，压缩了纵向空间。这个方案成为后来无数中置超跑的模板。']
  },
  {
    id: 'res7', title: '奔驰 300 SL 鸥翼：从赛道到公路', era: '1950s', country: '德国', type: '车型研究',
    author: '档案管理员', date: '2026-11-05', read: 14200, cover: 'linear-gradient(135deg,#1a1a1a,#8f0c26)',
    summary: '为了应对高门槛的管状车架，工程师把车门向上打开。一个工程约束，最终成了汽车史上最著名的设计符号。',
    points: ['空间管状车架带来的车门难题', '机械增压直列六缸的技术来源', '欧规与美规版本的市场差异'],
    body: ['鸥翼门的诞生纯粹是工程妥协：为了在轻量化的管状车架中留出足够的进出空间，传统侧开门无法实现，只能向上开启。', '这个被迫的选择成了 300 SL 最具辨识度的特征。它提醒我们，许多经典设计并非来自美学决策，而是工程师对约束条件的回答。']
  },
  {
    id: 'res8', title: '丰田 2000GT 与日本 GT 的起点', era: '1960s', country: '日本', type: '车型研究',
    author: '海峡车谈', date: '2026-11-02', read: 12100, cover: 'linear-gradient(135deg,#123f8a,#c8102e)',
    summary: '只有三百余台产量，却让世界第一次认真看待日本跑车。它的故事是技术积累与文化输出如何相互作用的样本。',
    points: ['与 Yamaha 合作开发的直列六缸', '铝合金车身与量产工艺的平衡', '在北美市场的传播与收藏现状'],
    body: ['2000GT 的意义超出了车型本身。在一片"日本只能造经济车"的判断中，它以完整的跑车工程证明了一种可能性。', '今天回看，它的价值不仅在于设计或性能，更在于它打开了此后几十年日本高性能车走向世界的通道。']
  },
  {
    id: 'res9', title: 'Type 57SC Atlantic：铝壳与中央脊梁', era: '1930s', country: '法国', type: '技术档案',
    author: '车辙档案', date: '2026-10-28', read: 15600, cover: 'linear-gradient(135deg,#3a2a18,#8a6d3b)',
    summary: '把飞机工程的铆接逻辑搬进汽车：两片铝壳沿中央脊梁咬合，形成一条从车顶贯穿到车尾的接缝。这是战前最激进的车身结构之一。',
    points: ['铝板常温手工成型的工艺限制', '中央脊梁如何替代传统车架承力', '现存车辆的原始铝壳认定争议'],
    body: ['Atlantic 的车身不是覆盖在车架上的外壳，而是参与承载的结构。两片铝壳在中央脊梁处铆接，既解决了铝板难以冲压复杂曲面的问题，也提供了额外的扭转刚度。', '这也让修复变得极其困难：任何一次车身重建，都可能改变这件孤品的原始结构信息。研究者必须先确认哪些铝板仍属于 1930 年代的那台车。']
  },
  {
    id: 'res10', title: '楔形之后：Countach 的空气动力学遗产', era: '1970s', country: '意大利', type: '设计研究',
    author: '楔形线', date: '2026-10-24', read: 13800, cover: 'linear-gradient(135deg,#0f4fa8,#8f0c26)',
    summary: '甘迪尼的楔形不止是造型，而是低风阻、后轮拱气流与视觉张力的共同结果。它定义了此后二十年超跑的比例语言。',
    points: ['低车头与陡峭尾部的气流分工', '轮拱开口对升力的实际影响', '从 Countach 到 Diablo 的布局延续'],
    body: ['Countach 的车身几乎完全由直线与楔面构成，这在风洞中带来了可预测的气流分离点，也让车尾的负压区更稳定。它的视觉冲击并非独立于工程。', '今天评价它的下压力数据并不出色，但设计史研究的重点从来不是单项最优，而是它如何重新定义了"超跑应该长什么样"。']
  }
];

AH.getTopic = function (id: any) { return AH.topics.find(function (x: any) { return x.id === id; }); };
AH.getReplies = function (id: any) { return AH.replies.filter(function (x: any) { return x.topicId === id; }); };
AH.getResearch = function (id: any) { return AH.researches.find(function (x: any) { return x.id === id; }); };


/* ---------- 具名导出（供组件按需引用） ---------- */
export const brands: Brand[] = AH.brands;
export const models: Model[] = AH.models;
export const news: NewsItem[] = AH.news;
export const reviews: Review[] = AH.reviews;
export const classics: Classic[] = AH.classics;
export const supercars: Supercar[] = AH.supercars;
export const usedCars: UsedCar[] = AH.usedCars;
export const topics: Topic[] = AH.topics;
export const replies: Reply[] = AH.replies;
export const researches: Research[] = AH.researches;
export const trimNames: TrimName[] = AH.trimNames;
export const priceBands: PriceBand[] = AH.priceBands;
export const topicCats: string[] = AH.topicCats;
export const classicEras: string[] = AH.classicEras;
export const usedGrades: string[] = AH.usedGrades;
export const levels: string[] = AH.levels;
export const energies: string[] = AH.energies;
export const figures: Record<string, NewsFigure> = AH.figures;

/* ---------- 查询方法 ---------- */
export function getBrand(id: string): Brand {
  return AH.getBrand(id) as Brand;
}
export function getModel(id: string | undefined | null): Model | undefined {
  return AH.getModel(id) as Model | undefined;
}
export function brandModels(brandId: string): Model[] {
  return AH.brandModels(brandId) as Model[];
}
export function getClassic(id: string): Classic | undefined {
  return AH.getClassic(id) as Classic | undefined;
}
export function getSuper(id: string): Supercar | undefined {
  return AH.getSuper(id) as Supercar | undefined;
}
export function getLegend(id: string): (Classic | Supercar) | undefined {
  return AH.getLegend(id) as (Classic | Supercar) | undefined;
}
export function getUsed(id: string): UsedCar | undefined {
  return AH.getUsed(id) as UsedCar | undefined;
}
export function getTopic(id: string): Topic | undefined {
  return AH.getTopic(id) as Topic | undefined;
}
export function getReplies(id: string): Reply[] {
  return AH.getReplies(id) as Reply[];
}
export function getResearch(id: string): Research | undefined {
  return AH.getResearch(id) as Research | undefined;
}

export default AH;
