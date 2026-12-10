'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { SavedReport } from '@/lib/types';
import { formatMetric } from '@/lib/validation';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function OverviewReportCards({ reports }: { reports: SavedReport[] }) {
  const grid = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const cards = grid.current?.querySelectorAll('.overview-poster');
        cards?.forEach((card, index) => {
          gsap.from(card, {
            y: 26,
            opacity: 0.55,
            duration: 0.62,
            delay: index * 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: card, start: 'top 92%', once: true },
          });
        });
      });
      return () => media.revert();
    },
    { scope: grid, dependencies: [reports], revertOnUpdate: true },
  );

  return (
    <ul className="overview-posters" ref={grid}>
      {reports.map((report) => (
        <li key={report.id} className="overview-poster">
          <Link href={`/wrapped/${report.id}`}>
            <header>
              <span>@{report.github_username}</span>
              <span>{report.visibility === 'public' ? 'Public' : 'Private'}</span>
            </header>
            <h3>{report.year}</h3>
            <dl>
              <div>
                <dt>Commits</dt>
                <dd>{formatMetric(report.payload.commits)}</dd>
              </div>
              <div>
                <dt>Active days</dt>
                <dd>{formatMetric(report.payload.activeDays)}</dd>
              </div>
            </dl>
            <span className="overview-poster-action">
              Open Wrapped <ArrowUpRight size={18} aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
