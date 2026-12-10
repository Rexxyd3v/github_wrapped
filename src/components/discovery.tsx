'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Archive, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button, ButtonLink } from './ui';
import { lastCompleteYear } from '@/lib/validation';
import type { DataSource } from '@/lib/types';

interface PublicReport {
  share_id: string;
  github_username: string;
  year: number;
  source: DataSource;
}

const pageSize = 12;

export function Discovery() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [page, setPage] = useState(0);
  const [request, setRequest] = useState(0);
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; configuration: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ q: search, year, page: String(page) });

    async function load() {
      try {
        const response = await fetch(`/api/discover?${params}`, { signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setError({
            message: data.error || 'The public archive could not be loaded.',
            configuration: data.code === 'CONFIGURATION',
          });
          return;
        }
        setReports(data.reports);
      } catch {
        if (!controller.signal.aborted) {
          setError({
            message: 'Could not connect to the public archive. Try again.',
            configuration: false,
          });
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [search, year, page, request]);

  const disabled = error?.configuration === true;
  const filtered = Boolean(search || year);

  function clearFilters() {
    setQuery('');
    setSearch('');
    setYear('');
    setPage(0);
  }

  return (
    <section className="discovery-index" aria-labelledby="discovery-title">
      <div className="discovery-index-head">
        <h2 id="discovery-title">Report index</h2>
        <span>
          <i /> Listed reports
        </span>
      </div>
      <form
        className="discovery-search"
        role="search"
        aria-label="Public reports"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(query.trim());
          setPage(0);
          setRequest((current) => current + 1);
        }}
      >
        <label>
          GitHub username
          <span className="discovery-query">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search a username"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={39}
              autoCapitalize="none"
              spellCheck={false}
              disabled={disabled}
            />
          </span>
        </label>
        <label>
          Year
          <select
            value={year}
            disabled={disabled}
            onChange={(event) => {
              setYear(event.target.value);
              setPage(0);
            }}
          >
            <option value="">All years</option>
            {Array.from({ length: lastCompleteYear() - 2007 }, (_, index) => (
              <option key={index}>{lastCompleteYear() - index}</option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={disabled}>
          Search <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </form>

      <div className="discovery-results" aria-busy={loading}>
        {loading ? (
          <div className="discovery-state discovery-loading" role="status">
            <span aria-hidden="true" />
            <p>Loading public reports…</p>
          </div>
        ) : error ? (
          <div className="discovery-state">
            <Archive size={30} strokeWidth={1.4} aria-hidden="true" />
            <div>
              <h3>Archive unavailable</h3>
              <p role="alert">{error.message}</p>
              {error.configuration ? (
                <ButtonLink href="/generate" arrow>
                  Create your Wrapped
                </ButtonLink>
              ) : (
                <Button secondary onClick={() => setRequest((current) => current + 1)}>
                  Try again
                </Button>
              )}
            </div>
          </div>
        ) : reports.length ? (
          <>
            <p className="discovery-count" role="status">
              {reports.length} {reports.length === 1 ? 'report' : 'reports'} on this page
              {search ? ` · Search: @${search}` : ''}
            </p>
            <ul className="discovery-list">
              {reports.map((report) => (
                <li key={report.share_id}>
                  <Link
                    href={`/w/${encodeURIComponent(report.share_id)}`}
                    className="discovery-row"
                  >
                    <span className="discovery-year">{report.year}</span>
                    <span className="discovery-name">
                      <strong>@{report.github_username}</strong>
                      <small>
                        {report.source === 'oauth' ? 'GitHub authorization' : 'Public data'}
                      </small>
                    </span>
                    <ArrowUpRight size={21} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="discovery-state">
            <Archive size={30} strokeWidth={1.4} aria-hidden="true" />
            <div>
              <h3>{filtered ? 'No matching reports' : 'No listed reports yet'}</h3>
              <p role="status">
                {filtered
                  ? 'Try a different username or year.'
                  : 'Reports will appear here when developers choose to list them.'}
              </p>
              {filtered ? (
                <Button secondary onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <ButtonLink href="/generate" arrow>
                  Create your Wrapped
                </ButtonLink>
              )}
            </div>
          </div>
        )}
      </div>

      {!error && (page > 0 || reports.length === pageSize) && (
        <nav className="discovery-pagination" aria-label="Report pages">
          <Button
            secondary
            disabled={page === 0 || loading}
            onClick={() => setPage((value) => value - 1)}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </Button>
          <span>Page {page + 1}</span>
          <Button
            secondary
            disabled={page === 100 || reports.length < pageSize || loading}
            onClick={() => setPage((value) => value + 1)}
          >
            Next <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </nav>
      )}
    </section>
  );
}
