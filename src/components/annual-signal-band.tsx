'use client';

import { useEffect, useRef, useState } from 'react';
const arrowGroups = [
  { first: 0, weights: ['wide'] },
  { first: 1, weights: ['line', 'wide'] },
  { first: 3, weights: ['line', 'line', 'wide'] },
  { first: 6, weights: ['line', 'wide', 'line'] },
  { first: 9, weights: ['line', 'line', 'line', 'wide'] },
] as const;

export function AnnualSignalBand() {
  const band = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!band.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.4),
      {
        threshold: 0.4,
      },
    );
    observer.observe(band.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="annual-signal-band" ref={band} data-visible={visible} aria-hidden="true">
      {arrowGroups.map(({ first, weights }) => (
        <span className="chevron-group" key={first}>
          {weights.map((weight, index) => (
            <i
              key={first + index}
              className="signal-chevron"
              data-weight={weight}
              style={{ animationDelay: `${(first + index) * 135 + 100}ms` }}
            />
          ))}
        </span>
      ))}
    </div>
  );
}
