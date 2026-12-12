'use client';

import { useState } from 'react';
import CarArt from './CarArt';
import type { CarBody } from '@/lib/data';
import { mediaStyle } from '@/lib/utils';

const ANGLES = [150, 200, 120, 260, 170, 310];

export default function UsedGallery({ color, body }: { color: string; body: CarBody }) {
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="gallery">
        <div className="main" style={mediaStyle(color, ANGLES[active])}>
          <CarArt body={body} />
        </div>
      </div>
      <div className="legend-thumbs">
        {ANGLES.map((a, i) => (
          <button
            key={a}
            className={i === active ? 'on' : ''}
            style={mediaStyle(color, a)}
            aria-label={`第 ${i + 1} 张`}
            onClick={() => setActive(i)}
          >
            <CarArt body={body} />
          </button>
        ))}
      </div>
    </div>
  );
}
