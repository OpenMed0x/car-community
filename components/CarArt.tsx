import type { CarBody } from '@/lib/data';

/* =========================================================
   车辆插画：工程图纸风格
   - 半透明填充 + 硬边描边，像剖视图线稿
   - 轮毂画双环 + 辐条，配地面基准刻度线
   - 纯 SVG，无外部图片依赖，断网可用
   ========================================================= */

const CAR_PATHS: Record<CarBody, { body: string; win: string; wheels: [number, number, number][] }> = {
  sedan: {
    body: 'M46 126C46 118 52 114 62 112L96 107C118 82 148 70 186 70C226 70 252 82 274 106L322 112C340 115 352 120 352 130V136C352 141 348 144 342 144H56C50 144 46 141 46 136Z',
    win: 'M106 103C124 84 150 77 186 77C218 77 242 86 260 104Z',
    wheels: [[116, 144, 21], [298, 144, 21]]
  },
  suv: {
    body: 'M42 124C42 114 50 108 62 106L88 102C104 76 128 64 168 62H250C286 64 306 78 320 100L344 104C356 107 362 113 362 122V130C362 136 357 139 350 139H54C47 139 42 136 42 130Z',
    win: 'M98 99C110 80 132 71 168 70H248C278 72 294 84 306 99Z',
    wheels: [[112, 139, 22], [300, 139, 22]]
  },
  mpv: {
    body: 'M40 126C40 112 48 104 62 102L84 98C96 70 114 58 146 56H262C300 56 322 72 332 98L348 102C358 105 364 112 364 122V130C364 136 359 139 352 139H50C44 139 40 136 40 130Z',
    win: 'M94 95C104 76 120 66 148 65H262C292 66 308 78 318 95Z',
    wheels: [[108, 139, 21], [300, 139, 21]]
  },
  coupe: {
    body: 'M40 130C40 121 48 116 60 114L96 109C122 91 154 83 192 83C232 83 262 95 284 111L330 114C346 116 354 121 354 129V134C354 139 349 142 342 142H52C46 142 40 139 40 134Z',
    win: 'M108 105C130 92 158 87 192 87C222 87 248 97 266 109Z',
    wheels: [[114, 142, 20], [294, 142, 20]]
  }
};

interface CarArtProps {
  body: CarBody | string;
  size?: number;
  className?: string;
}

const TICKS = [60, 110, 160, 210, 260, 310];

export default function CarArt({ body, size, className }: CarArtProps) {
  const key = (body in CAR_PATHS ? body : 'sedan') as CarBody;
  const p = CAR_PATHS[key];

  return (
    <svg
      viewBox="0 0 400 180"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={size ? { width: size, height: size * 0.45 } : undefined}
    >
      {/* 地面基准线 + 刻度 */}
      <g stroke="rgba(255,255,255,.22)" strokeWidth="1">
        <line x1="36" y1="158" x2="364" y2="158" strokeDasharray="2 7" />
        {TICKS.map((x) => (
          <line key={x} x1={x} y1="158" x2={x} y2="164" />
        ))}
      </g>

      {/* 车身：极淡填充 + 硬边描边 */}
      <path d={p.body} fill="rgba(206,216,228,.06)" />
      <path
        d={p.body}
        fill="none"
        stroke="#cdd6e0"
        strokeOpacity="0.82"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* 玻璃剖面 */}
      <path d={p.win} fill="rgba(79,195,206,.10)" stroke="rgba(79,195,206,.62)" strokeWidth="1" />
      <path d={p.win} fill="none" stroke="rgba(79,195,206,.28)" strokeWidth="3" strokeLinejoin="round" />

      {/* 轮毂：外圈 + 胎圈 + 辐条 + 中心轴 */}
      {p.wheels.map((t, i) => {
        const [cx, cy, r] = t;
        const spokes = Array.from({ length: 6 }, (_, k) => {
          const a = (Math.PI * 2 * k) / 6 - Math.PI / 2;
          return {
            x1: cx + Math.cos(a) * r * 0.34,
            y1: cy + Math.sin(a) * r * 0.34,
            x2: cx + Math.cos(a) * r * 0.86,
            y2: cy + Math.sin(a) * r * 0.86
          };
        });
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="rgba(12,14,17,.9)" stroke="#cdd6e0" strokeOpacity=".7" strokeWidth="1.2" />
            <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="rgba(205,214,224,.42)" strokeWidth="1" />
            {spokes.map((s, k) => (
              <line key={k} {...s} stroke="rgba(205,214,224,.4)" strokeWidth="1" />
            ))}
            <circle cx={cx} cy={cy} r={r * 0.14} fill="none" stroke="rgba(255,106,26,.85)" strokeWidth="1.2" />
          </g>
        );
      })}

      {/* 车灯：橙色信号点 */}
      <circle cx={key === 'coupe' ? 344 : 336} cy={key === 'mpv' ? 116 : 118} r="3.2" fill="#ff6a1a" opacity="0.9" />
      <circle cx={key === 'coupe' ? 344 : 336} cy={key === 'mpv' ? 116 : 118} r="7" fill="none" stroke="rgba(255,106,26,.35)" strokeWidth="1" />
    </svg>
  );
}
