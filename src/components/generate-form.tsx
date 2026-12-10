'use client';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight, LoaderCircle, Check } from 'lucide-react';
import { Badge, Button, ButtonLink, Notice } from './ui';
import { useSession } from './session';
import { generationSchema, lastCompleteYear } from '@/lib/validation';
import type { ReportEnvelope } from '@/lib/types';

export function GenerateForm() {
  const search = useSearchParams(),
    router = useRouter();
  const { user } = useSession();
  const [username, setUsername] = useState(search.get('username') || '');
  const [year, setYear] = useState(Number(search.get('year')) || lastCompleteYear());
  const [authorized, setAuthorized] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(''),
    [retryAt, setRetryAt] = useState('');
  useEffect(() => {
    if (user && !search.get('username')) setUsername(user.username);
  }, [user, search]);
  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setRetryAt('');
    const input = generationSchema.safeParse({
      username,
      year,
      authorized,
      regenerate: search.get('regenerate') === 'true',
    });
    if (!input.success) {
      setError(input.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input.data),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.retryAt) setRetryAt(data.retryAt);
        throw new Error(data.error);
      }
      const envelope = data as ReportEnvelope;
      try {
        sessionStorage.setItem(`wrapped:${envelope.report.id}`, JSON.stringify(envelope));
        sessionStorage.setItem('wrapped:last', envelope.report.id);
      } catch {
        throw new Error(
          'Your browser storage is full or disabled. Enable session storage and try again.',
        );
      }
      router.push(`/wrapped/${envelope.report.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not generate the report.');
      setBusy(false);
    }
  }
  return (
    <div className="two-grid generate-grid">
      <form className="card generate-card" onSubmit={generate} aria-busy={busy}>
        <h2>Report details</h2>
        <label htmlFor="username">GitHub username</label>
        <input
          id="username"
          name="username"
          placeholder="e.g. octocat"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setAuthorized(false);
          }}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={39}
          disabled={busy}
          required
          aria-describedby="username-help"
        />
        <p className="field-help" id="username-help">
          Use any valid GitHub username. Public data by default.
        </p>
        <label htmlFor="year">Year</label>
        <select
          id="year"
          value={year}
          disabled={busy}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {Array.from(
            { length: new Date().getUTCFullYear() - 2007 },
            (_, i) => new Date().getUTCFullYear() - i,
          ).map((y) => (
            <option value={y} key={y}>
              {y}
              {y === new Date().getUTCFullYear() ? ' · In progress' : ''}
            </option>
          ))}
        </select>
        {user && username.toLowerCase() === user.username.toLowerCase() && (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(e) => setAuthorized(e.target.checked)}
              disabled={busy}
            />
            <span>Use my GitHub authorization</span>
          </label>
        )}
        {error && (
          <Notice error>
            {error}
            {retryAt && <p>Try again after {new Date(retryAt).toLocaleTimeString()}.</p>}
          </Notice>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={17} /> Gathering your year…
            </>
          ) : (
            <>
              Generate Wrapped <ArrowUpRight size={17} />
            </>
          )}
        </Button>
        {busy ? (
          <div className="generation-status" role="status">
            <Check size={15} />
            <span>Username validated. Requesting available activity from GitHub…</span>
          </div>
        ) : (
          <p className="field-help">No account required. Nothing is published automatically.</p>
        )}
        {!user && (
          <div className="sign-in-prompt">
            <h3>Want to save your report?</h3>
            <ButtonLink href="/signin" secondary>
              Continue with GitHub
            </ButtonLink>
            <p className="field-help">
              GitHub authorization is optional. You’ll review permissions before you continue.
            </p>
          </div>
        )}
      </form>
      <aside className="stack">
        <div className="card">
          <Badge>Public data</Badge>
          <h2>
            A clear picture.
            <br />
            An honest one.
          </h2>
          <p>
            We use available GitHub data. Unavailable statistics are marked, and language breakdowns
            describe repositories—not time spent coding.
          </p>
        </div>
        <div className="card">
          <h3>Your privacy comes first.</h3>
          <p>
            Nothing is published until you choose to share it. Signing in never makes a report
            public.
          </p>
        </div>
        <p className="aside-note">
          A quiet year is still a year.
          <br />
          Your contribution count is never a measure of your worth.
        </p>
      </aside>
    </div>
  );
}
