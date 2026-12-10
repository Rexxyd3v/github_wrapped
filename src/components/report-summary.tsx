'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toPng } from 'html-to-image';
import { Download, Copy, LoaderCircle, Check } from 'lucide-react';
import { useReport } from './use-report';
import { useSession } from './session';
import { Badge, Button, ButtonLink, Notice } from './ui';
import { Showcase } from './showcase';
import type { SavedReport } from '@/lib/types';

export function ReportSummary({ id }: { id: string }) {
  const { envelope, saved, setSaved, loading, error } = useReport(id),
    { user } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(''),
    [message, setMessage] = useState(''),
    [failure, setFailure] = useState(''),
    [duplicate, setDuplicate] = useState<string | null>(null),
    [copied, setCopied] = useState(false);
  const art = useRef<HTMLDivElement>(null);
  if (loading)
    return (
      <div className="loading-screen">
        <LoaderCircle className="spin" />
        <p className="muted">Opening your report…</p>
      </div>
    );
  if (error || !envelope)
    return (
      <div className="error-page">
        <h1>This report isn’t available.</h1>
        <p>{error}</p>
        <ButtonLink href="/generate">Create your Wrapped</ButtonLink>
      </div>
    );
  const { report, receipt } = envelope;
  async function save(regenerate = false) {
    setBusy('save');
    setFailure('');
    setMessage('');
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipt, regenerate }),
      });
      const data = await response.json();
      if (response.status === 409) {
        setDuplicate(data.existingId || '');
        throw new Error(data.error);
      }
      if (!response.ok) throw new Error(data.error);
      setSaved(data.report);
      setMessage('Saved to your private archive.');
      setDuplicate(null);
      router.replace(`/report/${data.report.id}`);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not save your report.');
    } finally {
      setBusy('');
    }
  }
  async function visibility(next: 'private' | 'public', listed = saved?.listed || false) {
    if (!saved) return;
    setBusy('sharing');
    setFailure('');
    setMessage('');
    try {
      const response = await fetch(`/api/reports/${saved.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visibility: next, listed }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSaved(data.report as SavedReport);
      setMessage(
        next === 'private'
          ? 'Report is private. Its previous public link has been revoked.'
          : 'Sharing settings saved.',
      );
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Could not save sharing settings.');
    } finally {
      setBusy('');
    }
  }
  async function download() {
    if (!art.current) return;
    setBusy('download');
    setFailure('');
    try {
      await document.fonts.ready;
      const dataUrl = await toPng(art.current, {
        width: 540,
        height: 960,
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `git-wrapped-${report.username}-${report.year}.png`;
      link.href = dataUrl;
      link.click();
      setMessage('Your 1080 × 1920 card is ready.');
    } catch {
      setFailure('The image could not be created. Try again in a current browser.');
    } finally {
      setBusy('');
    }
  }
  const shareUrl = saved?.share_id
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/w/${saved.share_id}`
    : '';
  return (
    <>
      <div className="page-heading">
        <Badge>09 / Your yearly summary</Badge>
        <h1>A year worth keeping.</h1>
      </div>
      <div className="two-grid share-grid">
        <div className="stack">
          <Showcase report={report} summary />
          <ButtonLink href={`/wrapped/${id}`} secondary>
            Replay your story ↗
          </ButtonLink>
        </div>
        <div className="card share-panel">
          <h2>Make it yours to share.</h2>
          {failure && <Notice error>{failure}</Notice>}
          {message && <Notice>{message}</Notice>}
          {!saved && (
            <>
              {user ? (
                <>
                  <p>Save this report to your private archive before publishing.</p>
                  <Button disabled={!!busy} onClick={() => save()}>
                    {busy === 'save' ? 'Saving…' : 'Save to my archive'}
                  </Button>
                  {duplicate !== null && (
                    <div className="stack">
                      {duplicate && (
                        <ButtonLink href={`/report/${duplicate}`} secondary>
                          Open existing report
                        </ButtonLink>
                      )}
                      <p>
                        Replacing the saved report makes it private and revokes its previous public
                        link.
                      </p>
                      <Button secondary disabled={!!busy} onClick={() => save(true)}>
                        Replace saved report
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p>
                    Sign in to save this report and manage public sharing. Your unsaved report stays
                    in this browser tab.
                  </p>
                  <ButtonLink href="/signin">Sign in to save</ButtonLink>
                </>
              )}
            </>
          )}
          {saved && (
            <>
              <p>Visibility</p>
              <div className="visibility-control">
                <Button
                  secondary
                  aria-pressed={saved.visibility === 'private'}
                  disabled={!!busy}
                  onClick={() => visibility('private')}
                >
                  Private
                </Button>
                <Button
                  secondary
                  aria-pressed={saved.visibility === 'public'}
                  disabled={!!busy}
                  onClick={() => visibility('public')}
                >
                  Public link
                </Button>
              </div>
              <p>Private reports are visible only to you. Publishing creates a public URL.</p>
              {saved.visibility === 'public' && (
                <>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={saved.listed}
                      disabled={!!busy}
                      onChange={(e) => visibility('public', e.target.checked)}
                    />
                    <span>Also list this report in public discovery</span>
                  </label>
                  <label htmlFor="public-url">Your public link</label>
                  <input
                    id="public-url"
                    value={shareUrl}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                  <div className="actions">
                    <Button
                      secondary
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(shareUrl);
                          setCopied(true);
                        } catch {
                          setFailure('Select and copy the public link above.');
                        }
                      }}
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? 'Copied' : 'Copy link'}
                    </Button>
                    <Link className="report-share-link" href={`/w/${saved.share_id}`}>
                      View public report ↗
                    </Link>
                  </div>
                </>
              )}
            </>
          )}
          <h3>Download your card</h3>
          <div className="pill-row">
            <Badge>Portrait · 1080 × 1920</Badge>
            <Badge>PNG</Badge>
          </div>
          <Button secondary disabled={!!busy} onClick={download}>
            {busy === 'download' ? (
              <LoaderCircle className="spin" size={17} />
            ) : (
              <Download size={17} />
            )}
            {busy === 'download' ? 'Creating image…' : 'Download image'}
          </Button>
        </div>
      </div>
      <details className="card source-notes">
        <summary>About this data</summary>
        <ul>
          {report.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </details>
      <div className="download-art" aria-hidden="true">
        <div ref={art}>
          <Showcase report={report} summary downloadable />
        </div>
      </div>
    </>
  );
}
