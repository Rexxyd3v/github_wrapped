'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { SavedReport, WrappedReport } from '@/lib/types';
import { formatMetric } from '@/lib/validation';

gsap.registerPlugin(ScrollTrigger, useGSAP);

function Calendar({ report }: { report: WrappedReport }) {
  const max = Math.max(1, ...report.calendar.map((day) => day.count));
  return (
    <div className="poster-calendar-wrap">
      <span className="poster-label">Contribution calendar</span>
      {report.calendar.length ? (
        <div
          className="poster-calendar"
          role="img"
          aria-label={`${report.year} contribution calendar. ${formatMetric(report.activeDays)} active days.`}
        >
          {report.calendar.map((day) => (
            <i
              key={day.date}
              title={`${day.date}: ${day.count} contributions`}
              style={{ opacity: day.count ? 0.35 + (0.65 * day.count) / max : 0.12 }}
            />
          ))}
        </div>
      ) : (
        <p className="poster-unavailable">Calendar unavailable for this report</p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="poster-stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function OverviewReportCards({ reports }: { reports: SavedReport[] }) {
  const grid = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        grid.current?.querySelectorAll<HTMLElement>('.overview-poster').forEach((card, index) => {
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: card, start: 'top 90%', once: true },
          });
          timeline
            .from(card, {
              y: 65,
              rotation: index === 1 ? 0 : index === 0 ? -3 : 3,
              opacity: 0,
              duration: 0.8,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            })
            .from(
              card.querySelectorAll('.poster-stat, .poster-headline, .poster-language'),
              { y: 18, opacity: 0, stagger: 0.07, duration: 0.5, clearProps: 'transform,opacity' },
              '-=.4',
            )
            .from(
              card.querySelectorAll('.poster-calendar i'),
              {
                scale: 0,
                stagger: { each: 0.001, from: 'start' },
                duration: 0.3,
                ease: 'power2.out',
                clearProps: 'transform',
              },
              '-=.3',
            );
          gsap.from(card.querySelectorAll('.poster-bar'), {
            scaleY: 0,
            transformOrigin: 'bottom',
            stagger: 0.04,
            duration: 0.7,
            scrollTrigger: { trigger: card, start: 'top 85%', once: true },
          });
        });
      });
      return () => media.revert();
    },
    { scope: grid, dependencies: [reports], revertOnUpdate: true },
  );
  const saved = [...reports].sort(
    (a, b) => b.year - a.year || b.updated_at.localeCompare(a.updated_at),
  )[0];
  if (!saved) return null;
  const report = saved.payload;
  const peak = [...report.months].sort((a, b) => b.count - a.count)[0];
  const peakLabel = peak?.count ? peak.month : 'Unavailable';
  const maxMonth = Math.max(1, ...report.months.map((month) => month.count));
  return (
    <ul className="overview-posters" ref={grid}>
      {['Activity', 'Highlights', 'Languages'].map((style, index) => (
        <li className={`overview-poster poster-style-${index}`} key={style}>
          <Link
            href={`/wrapped/${saved.id}?chapter=${[2, 6, 3][index]}`}
            aria-label={`Open ${report.year} ${style.toLowerCase()} for ${report.username}`}
          >
            <header className="poster-profile">
              {report.avatarUrl && (
                <Image src={report.avatarUrl} alt="" width={46} height={46} unoptimized />
              )}
              <div>
                <span className="poster-label">@{report.username}</span>
                <h3>My {report.year}</h3>
              </div>
              <span className="poster-edition">0{index + 1}</span>
            </header>
            {index === 0 ? (
              <>
                <dl className="poster-bento">
                  <div className="poster-stat poster-commits">
                    <dt>Commits</dt>
                    <dd>{formatMetric(report.commits)}</dd>
                    <div className="poster-bars" aria-label="Monthly contribution pattern">
                      {report.months.map((month) => (
                        <i
                          className="poster-bar"
                          key={month.month}
                          title={`${month.month}: ${month.count}`}
                          style={{ height: `${Math.max(3, (month.count / maxMonth) * 100)}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <Stat label="Active days" value={formatMetric(report.activeDays)} />
                  <Stat label="Peak month" value={peakLabel} />
                  <Stat label="Repositories" value={formatMetric(report.repositories)} />
                  <Stat label="Stars" value={formatMetric(report.stars)} />
                </dl>
                <div className="poster-language">
                  <span className="poster-label">Top language</span>
                  <strong>{report.languages[0]?.name ?? 'Unavailable'}</strong>
                </div>
                <Calendar report={report} />
              </>
            ) : index === 1 ? (
              <>
                <div className="poster-headline">
                  <p>This year, I made</p>
                  <strong>{formatMetric(report.commits)}</strong>
                  <h4>
                    commits.
                    <br />
                    Every one counts.
                  </h4>
                </div>
                <dl className="poster-highlight-grid">
                  <Stat label="Active days" value={formatMetric(report.activeDays)} />
                  <Stat label="Pull requests" value={formatMetric(report.pullRequests)} />
                  <Stat label="Peak month" value={peakLabel} />
                  <Stat label="Issues" value={formatMetric(report.issues)} />
                </dl>
                <Calendar report={report} />
              </>
            ) : (
              <>
                <div className="poster-headline">
                  <h4>
                    The code
                    <br />
                    behind my year
                    <span className="poster-spark" aria-hidden="true">
                      <Sparkles />
                    </span>
                  </h4>
                </div>
                <Calendar report={report} />
                <ol className="poster-languages">
                  {report.languages.slice(0, 5).map((language) => (
                    <li className="poster-language" key={language.name}>
                      <span>{language.name}</span>
                      <strong>{Math.round(language.percentage)}%</strong>
                    </li>
                  ))}
                </ol>
                {!report.languages.length && (
                  <p className="poster-unavailable">Language data unavailable</p>
                )}
                <p className="poster-label">
                  {report.languageBasis === 'bytes'
                    ? 'Share of repository code bytes'
                    : 'Share of repositories'}
                </p>
                <dl className="poster-ledger">
                  <Stat label="Commits" value={formatMetric(report.commits)} />
                  <Stat label="Active days" value={formatMetric(report.activeDays)} />
                  <Stat label="Stars" value={formatMetric(report.stars)} />
                </dl>
              </>
            )}
            <footer className="overview-poster-action">
              <span>Git Wrapped / {style}</span>
              <ArrowUpRight size={19} aria-hidden="true" />
            </footer>
          </Link>
          <div className="poster-caption">
            <span>
              0{index + 1} / {style}
            </span>
            <span>{saved.visibility} report</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
