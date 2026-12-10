'use client';
import { usePathname } from 'next/navigation';
import { type ReactNode, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { StickerCluster } from './page-sticker';
import { StarAccents } from './star-sticker';

const sections = {
  generate: { label: 'Create a report', stickers: ['terminal', 'calendar', 'build'] },
  explore: { label: 'Public reports', stickers: ['pulse', 'share', 'discover'] },
  dashboard: { label: 'Private archive', stickers: ['calendar', 'lock', 'archive'] },
  account: { label: 'Account settings', stickers: ['terminal', 'archive', 'lock'] },
  about: { label: 'About the project', stickers: ['build', 'pulse', 'docs'] },
  privacy: { label: 'Privacy policy', stickers: ['archive', 'docs', 'lock'] },
  terms: { label: 'Terms of service', stickers: ['terminal', 'lock', 'docs'] },
  report: { label: 'Report summary', stickers: ['calendar', 'archive', 'share'] },
  w: { label: 'Shared report', stickers: ['pulse', 'archive', 'share'] },
} as const;

export function PageExperience({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const route = pathname.split('/')[1];
  const section = sections[route as keyof typeof sections];
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!route) return;
      const media = gsap.matchMedia();
      media.add(
        '(prefers-reduced-motion: no-preference)',
        () => {
          const heading = scope.current?.querySelector(
            '.page-heading h1, .empty-state h1, h1:has(.split-ink)',
          );
          if (!heading) return;
          gsap.from(heading, {
            clipPath: 'inset(0 0 100% 0)',
            y: 22,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,clipPath',
          });
        },
        scope,
      );
      return () => media.revert();
    },
    { scope, dependencies: [pathname], revertOnUpdate: true },
  );
  return (
    <div ref={scope} className="page-experience" data-page={route || 'home'}>
      {route && <StarAccents />}
      {section && (
        <div className="page-registration">
          <span className="signal-pulse">
            <i aria-hidden="true" /> {section.label}
          </span>
          <StickerCluster kinds={section.stickers} />
        </div>
      )}
      <div className="route-content">{children}</div>
    </div>
  );
}
