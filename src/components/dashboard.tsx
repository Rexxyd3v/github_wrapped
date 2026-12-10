'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Settings, Plus, LoaderCircle } from 'lucide-react';
import { useSession } from './session';
import { Badge, Button, ButtonLink, MetricCard, Notice } from './ui';
import { ConfirmDialog } from './confirm-dialog';
import { OverviewReportCards } from './overview-report-cards';
import type { SavedReport } from '@/lib/types';
import { currentWrappedYear } from '@/lib/validation';

export function Dashboard({ overview = false }: { overview?: boolean } = {}) {
  const { user, loading: sessionLoading } = useSession();
  const [reports, setReports] = useState<SavedReport[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [year, setYear] = useState('all'),
    [visibility, setVisibility] = useState('all'),
    [deleting, setDeleting] = useState<SavedReport | null>(null),
    [busy, setBusy] = useState(false),
    [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    setPending(sessionStorage.getItem('wrapped:last'));
  }, []);
  useEffect(() => {
    if (!user) {
      if (!sessionLoading) setLoading(false);
      return;
    }
    let alive = true;
    fetch('/api/reports')
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        if (alive) setReports(data.reports);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [user, sessionLoading]);
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/reports/${deleting.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReports((r) => r.filter((row) => row.id !== deleting.id));
      setDeleting(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete report.');
    } finally {
      setBusy(false);
    }
  }
  if (sessionLoading || loading)
    return (
      <div className="loading-screen">
        <LoaderCircle className="spin" />
        <p className="muted">Opening your archive…</p>
      </div>
    );
  if (!user)
    return (
      <div className="empty-state">
        <Badge>Your workspace</Badge>
        <div className="archive-signature" aria-hidden="true">
          <span>git init</span>
          <span>your next chapter_</span>
        </div>
        <h1>Your years. All here.</h1>
        <p>
          Sign in with GitHub to save reports, revisit your archive, and control who sees your
          Wrapped.
        </p>
        <ButtonLink href="/signin">Sign in with GitHub</ButtonLink>
      </div>
    );
  const visibleReports = overview
    ? reports.slice(0, 3)
    : reports.filter(
        (r) =>
          (year === 'all' || r.year === Number(year)) &&
          (visibility === 'all' || r.visibility === visibility),
      );
  const currentYear = currentWrappedYear();
  const createHref = `/generate?${new URLSearchParams({ username: user.username, year: String(currentYear) })}`;
  return (
    <>
      <div className="page-heading dashboard-top">
        <div className="heading-row">
          <div className="stack">
            <h1>
              {overview ? (
                <span className="split-ink">Your overview.</span>
              ) : (
                'Your years. All here.'
              )}
            </h1>
            <p className="dashboard-profile muted">
              {user.avatarUrl && (
                <Image src={user.avatarUrl} alt="" width={32} height={32} unoptimized />
              )}
              <span>@{user.username}</span>
            </p>
          </div>
          <ButtonLink href={createHref}>
            {overview ? `Create ${currentYear} Wrapped` : 'New Wrapped'}{' '}
            <Plus size={17} aria-hidden="true" />
          </ButtonLink>
        </div>
        <Link className="account-link" href="/account">
          <Settings size={15} /> Account & privacy
        </Link>
      </div>
      {error && (
        <div className="save-notice">
          <Notice error>{error}</Notice>
        </div>
      )}
      {pending && (
        <div className="save-notice">
          <Notice>
            You have a report in this browser tab.{' '}
            <Link href={`/report/${pending}`}>Continue to save or share it →</Link>
          </Notice>
        </div>
      )}
      <div className="three-grid">
        <MetricCard
          label="Saved reports"
          value={String(reports.length)}
          note="Your personal archive"
        />
        <MetricCard
          label="Published reports"
          value={String(reports.filter((r) => r.visibility === 'public').length)}
          note="You control each public link"
        />
        <MetricCard
          label="Latest year"
          value={reports.length ? String(Math.max(...reports.map((r) => r.year))) : '—'}
          note="Your latest saved year"
        />
      </div>
      <div className="section-heading">
        <h2>{overview ? 'Your year, three perspectives' : 'Your archive'}</h2>
        {overview ? (
          <Link className="account-link" href="/dashboard">
            View full archive
          </Link>
        ) : (
          <div className="filters">
            <label className="sr-only" htmlFor="archive-year">
              Filter by year
            </label>
            <select id="archive-year" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="all">All years</option>
              {[...new Set(reports.map((r) => r.year))]
                .sort((a, b) => b - a)
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
            <label className="sr-only" htmlFor="archive-visibility">
              Filter by visibility
            </label>
            <select
              id="archive-visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
            >
              <option value="all">All visibility</option>
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </div>
        )}
      </div>
      {visibleReports.length && overview ? (
        <OverviewReportCards reports={visibleReports} />
      ) : visibleReports.length ? (
        <div className="three-grid">
          {visibleReports.map((r) => (
            <article className="card report-card" key={r.id}>
              <div className="report-year">{r.year}</div>
              <h3>Your year. Your code.</h3>
              <p className="report-username">@{r.github_username}</p>
              <small>
                {r.visibility === 'public' ? 'Public' : 'Private'} ·{' '}
                {r.payload.source === 'oauth' ? 'OAuth-authorized' : 'Public-data'} report
              </small>
              <ButtonLink href={`/wrapped/${r.id}`} secondary arrow>
                Open report
              </ButtonLink>
              <div className="report-actions">
                <Link className="text-button" href={`/report/${r.id}`}>
                  Manage sharing
                </Link>
                <button className="text-button danger-text" onClick={() => setDeleting(r)}>
                  Delete report
                </button>
              </div>
              <Link
                className="text-button"
                href={`/generate?username=${r.github_username}&year=${r.year}&regenerate=true`}
              >
                Regenerate this year ↗
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="card empty-state">
          <h2>
            {reports.length ? 'No reports match these filters.' : 'Your first chapter is waiting.'}
          </h2>
          <p>
            {reports.length
              ? 'Choose another year or visibility.'
              : 'Generate a Wrapped, then save it to start your personal archive. Reports remain private until you publish them.'}
          </p>
          {!overview && <ButtonLink href={createHref}>Create a Wrapped</ButtonLink>}
        </div>
      )}
      {!overview && (
        <div className="card archive-info">
          <h3>One report per developer, per year.</h3>
          <p>
            Already saved that year? Open it from your archive, or explicitly regenerate and replace
            it. Replacing revokes its previous public link.
          </p>
        </div>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete your ${deleting.year} report?`}
          onClose={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <p>
            This removes @{deleting.github_username}’s saved report and revokes its public link.
            This action cannot be undone.
          </p>
          {error && <Notice error>{error}</Notice>}
          <div className="actions">
            <Button secondary disabled={busy} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button className="danger" disabled={busy} onClick={remove}>
              {busy ? 'Deleting…' : 'Delete report'}
            </Button>
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}
