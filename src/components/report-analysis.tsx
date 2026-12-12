'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from './session';
import { Button, Notice } from './ui';
import { Heatmap } from './heatmap';
import { reportInsights, metricChange } from '@/lib/report-insights';
import { formatMetric } from '@/lib/validation';
import type { SavedReport, WrappedReport, ReportEnvelope } from '@/lib/types';

export function ReportAnalysis({ report }: { report: WrappedReport }) {
  const { user } = useSession();
  const router = useRouter();
  const [archive, setArchive] = useState<SavedReport[]>([]);
  const [selected, setSelected] = useState('');
  const [loadError, setLoadError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    fetch('/api/reports', { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load previous years.');
        setArchive(data.reports);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user]);
  const available = archive
    .filter(
      (item) =>
        item.github_username.toLowerCase() === report.username.toLowerCase() &&
        item.year !== report.year,
    )
    .sort((a, b) => b.year - a.year);
  const previous =
    available.find((item) => item.id === selected) ??
    available.find((item) => item.year === report.year - 1) ??
    available[0];
  const insights = reportInsights(report);
  async function refreshReport() {
    setBusy(true);
    setRefreshError('');
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: report.username,
          year: report.year,
          authorized: report.source === 'oauth',
          regenerate: true,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          `${data.error || 'Could not refresh report.'}${data.retryAt ? ` Retry after ${new Date(data.retryAt).toLocaleTimeString()}.` : ''}`,
        );
      const fresh = data as ReportEnvelope;
      sessionStorage.setItem(`wrapped:${fresh.report.id}`, JSON.stringify(fresh));
      sessionStorage.setItem('wrapped:last', fresh.report.id);
      router.push(`/report/${fresh.report.id}`);
    } catch (error) {
      setRefreshError(error instanceof Error ? error.message : 'Could not refresh.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="report-analysis" aria-label="Report insights and comparison">
      <div className="report-freshness">
        <div>
          <span className="eyebrow">Data snapshot</span>
          <p>
            Last updated{' '}
            <time dateTime={report.generatedAt}>
              {new Date(report.generatedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC
            </time>
          </p>
          <small>Refresh opens a new draft. Save it to replace your archived version.</small>
        </div>
        <Button
          secondary
          disabled={busy || (report.source === 'oauth' && !user)}
          onClick={refreshReport}
        >
          {busy ? 'Refreshing…' : 'Refresh report ↻'}
        </Button>
      </div>
      {refreshError && <Notice error>{refreshError}</Notice>}
      <div className="section-heading">
        <h2>Your patterns, uncovered.</h2>
      </div>
      <dl className="insight-grid">
        <div>
          <dt>Longest contribution streak</dt>
          <dd>{insights.longest === null ? 'Unavailable' : `${insights.longest} days`}</dd>
          <p>Consecutive days with available contributions.</p>
        </div>
        <div>
          <dt>Busiest weekday</dt>
          <dd>{insights.busiest}</dd>
          <p>Highest total contributions, in UTC.</p>
        </div>
        <div>
          <dt>Biggest monthly increase</dt>
          <dd>
            {insights.jump
              ? `+${insights.jump.delta.toLocaleString()}`
              : report.months.length
                ? 'No increase'
                : 'Unavailable'}
          </dd>
          <p>
            {insights.jump
              ? `${insights.jump.from} → ${insights.jump.to}, completed months only.`
              : 'Compared across completed months.'}
          </p>
        </div>
      </dl>
      <div className="comparison-panel">
        <div className="section-heading">
          <h2>Year against year.</h2>
          {previous && (
            <label>
              Compare with{' '}
              <select value={previous.id} onChange={(event) => setSelected(event.target.value)}>
                {available.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.year}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {loading ? (
          <p role="status">Loading saved years…</p>
        ) : loadError ? (
          <Notice error>{loadError}</Notice>
        ) : previous ? (
          <>
            <p>
              Saved snapshots for @{report.username}. A year generated before December 31 may be
              incomplete; totals cover the available period.
            </p>
            {report.source !== previous.payload.source && (
              <p>These reports use different data sources; their coverage may differ.</p>
            )}
            <div className="comparison-table-wrap">
              <table className="comparison-table">
                <caption className="sr-only">Yearly activity comparison</caption>
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>{previous.year}</th>
                    <th>{report.year}</th>
                    <th>Change</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ['Commits', 'commits'],
                      ['Active days', 'activeDays'],
                      ['Pull requests', 'pullRequests'],
                    ] as const
                  ).map(([label, key]) => (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      <td>{formatMetric(previous.payload[key])}</td>
                      <td>{formatMetric(report[key])}</td>
                      <td>{metricChange(report[key], previous.payload[key])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="language-shift">
              Top language: <strong>{previous.payload.languages[0]?.name ?? 'Unavailable'}</strong>{' '}
              → <strong>{report.languages[0]?.name ?? 'Unavailable'}</strong>
            </p>
            <small>
              Languages describe repository snapshots, not coding time during each year.
            </small>
          </>
        ) : (
          <p>
            {user
              ? 'Save another year for this GitHub account to compare activity.'
              : 'Sign in and save reports from two years to compare them.'}{' '}
            {user && report.year > 2008 ? (
              <Link
                href={`/generate?username=${encodeURIComponent(report.username)}&year=${report.year - 1}`}
              >
                Create {report.year - 1} Wrapped ↗
              </Link>
            ) : !user ? (
              <Link href="/signin">Sign in ↗</Link>
            ) : null}
          </p>
        )}
      </div>
      <section className="interactive-calendar">
        <h2>Explore your days.</h2>
        <Heatmap calendar={report.calendar} showMonths interactive />
      </section>
    </section>
  );
}
