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
          gsap.from(select('.annual-title h1'), {
            clipPath: 'inset(0 0 100% 0)',
            y: 24,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,clipPath',
          });
          gsap.from(select('.annual-build li'), {
            y: 12,
            opacity: 0.28,
            stagger: 0.045,
            duration: 0.5,
            ease: 'power2.out',
            clearProps: 'opacity,transform',
          });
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
