'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import type { ListedReport } from '@/lib/types';
import { formatMetric } from '@/lib/validation';

export function ReportGallery({
  reports,
  replay = false,
}: {
  reports: ListedReport[];
  replay?: boolean;
}) {
  return (
    <ul className="report-gallery">
      {reports.map((report, index) => (
        <li
          key={report.share_id}
          style={{ '--card-delay': `${Math.min(index, 5) * 95}ms` } as CSSProperties}
        >
          <ProfilePoster report={report} replay={replay} />
        </li>
      ))}
    </ul>
  );
}

function ProfilePoster({ report, replay }: { report: ListedReport; replay: boolean }) {
  const [failedImage, setFailedImage] = useState('');
  const { github_username: username, preview, year } = report;
  const avatar = preview?.avatarUrl;
  return (
    <Link
      className="profile-poster"
      href={`/w/${encodeURIComponent(report.share_id)}${replay ? '/story' : ''}`}
    >
      <div className="profile-poster-id">
        <span className="profile-poster-avatar" aria-hidden="true">
          {avatar && avatar !== failedImage ? (
            <Image
              src={avatar}
              alt=""
              width={48}
              height={48}
              unoptimized
              onError={() => setFailedImage(avatar)}
            />
          ) : (
            username.slice(0, 2).toUpperCase()
          )}
        </span>
        <strong>@{username}</strong>
      </div>
      <span className="profile-poster-year">{year}</span>
      <div className="profile-poster-metrics">
        {preview && (
          <dl>
            <div>
              <dt>Commits</dt>
              <dd>{formatMetric(preview.commits)}</dd>
            </div>
            <div>
              <dt>Active days</dt>
              <dd>{formatMetric(preview.activeDays)}</dd>
            </div>
            <div>
              <dt>Top language</dt>
              <dd>{preview.topLanguage || 'Unavailable'}</dd>
            </div>
          </dl>
        )}
      </div>
      <span className="profile-poster-action">
        {replay ? 'Watch replay' : 'Open report'} <ArrowUpRight size={20} aria-hidden="true" />
      </span>
    </Link>
  );
}

export function FeaturedReports() {
  const [reports, setReports] = useState<ListedReport[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/discover?page=0', { signal: controller.signal });
        if (!response.ok) return;
        const data: { reports: ListedReport[] } = await response.json();
        if (!controller.signal.aborted) setReports(data.reports.slice(0, 3));
      } catch {
        // The Home page can render without listed reports.
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  if (!reports.length) return null;

  return (
    <section className="featured-reports" aria-labelledby="featured-reports-title">
      <header>
        <h2 id="featured-reports-title">
          <span className="split-ink split-ink-violet">Developer stories.</span>
        </h2>
        <Link href="/explore">
          Explore the archive <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </header>
      <ReportGallery reports={reports} replay />
    </section>
  );
}
