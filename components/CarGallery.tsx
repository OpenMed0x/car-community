'use client';

import { useState } from 'react';
import CarArt from './CarArt';
import type { CarBody } from '@/lib/data';
import { mediaStyle } from '@/lib/utils';

const ANGLES = [150, 200, 120, 260, 170];

interface Props {
  color: string;
  body: CarBody;
  badge: string;
}

export default function CarGallery({ color, body, badge }: Props) {
  const [active, setActive] = useState(0);

  return (
    <div className="gallery">
      <div className="main" style={mediaStyle(color, ANGLES[active])}>
        <CarArt body={body} />
      </div>
      <span className="g-badge">{badge}</span>
      <span className="g-count">{`${active + 1} / ${ANGLES.length}`}</span>
      <div className="thumbs">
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
