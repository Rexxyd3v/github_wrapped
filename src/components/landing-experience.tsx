'use client';
import { useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export function LandingExperience({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
          const select = gsap.utils.selector(scope.current);
          gsap
            .timeline()
            .from(select('.annual-title-line'), {
              clipPath: 'inset(0 100% 0 0)',
              x: (index) => (index === 0 ? -42 : 42),
              y: 28,
              skewY: -5,
              stagger: 0.13,
              duration: 0.64,
              ease: 'power4.out',
              clearProps: 'transform,clipPath',
            })
            .from(
              select('.annual-build h2'),
              {
                clipPath: 'inset(0 0 100% 0)',
                y: 28,
                duration: 0.48,
                ease: 'power4.out',
                clearProps: 'transform,clipPath',
              },
              0.26,
            )
            .from(
              select('.annual-build li'),
              {
                x: -20,
                opacity: 0.35,
                stagger: 0.085,
                duration: 0.42,
                ease: 'power3.out',
                clearProps: 'opacity,transform',
              },
              0.43,
            );
        },
        scope,
      );
      return () => media.revert();
    },
    { scope },
  );
  return (
    <div ref={scope} className="landing-experience" data-motion-engine="gsap">
      {children}
    </div>
  );
}
