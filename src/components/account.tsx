'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from './session';
import { Badge, Button, ButtonLink, Notice } from './ui';
import { ConfirmDialog } from './confirm-dialog';

export function Account() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();
  const [action, setAction] = useState<'delete' | 'disconnect' | null>(null),
    [confirmation, setConfirmation] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  function clearLocal() {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith('wrapped:'))
      .forEach((k) => sessionStorage.removeItem(k));
  }
  async function logout() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Could not sign out. Try again.');
      clearLocal();
      await refresh();
      router.push('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  }
  async function perform() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, confirmation }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      clearLocal();
      await refresh();
      router.push('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not complete your request.');
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <div className="loading-screen">Loading your account…</div>;
  if (!user)
    return (
      <div className="empty-state">
        <div className="account-signature" aria-hidden="true">
          {}
          <span>YOU OWN THE STORY.</span>
        </div>
        <h1>Your account. Your rules.</h1>
        <p>Sign in to manage your GitHub connection and saved reports.</p>
        <ButtonLink href="/signin">Sign in with GitHub</ButtonLink>
      </div>
    );
  return (
    <>
      <div className="page-heading">
        <h1>Your account. Your rules.</h1>
      </div>
      {error && !action && (
        <div className="save-notice">
          <Notice error>{error}</Notice>
        </div>
      )}
      {user.deletionPending && (
        <div className="save-notice">
          <Notice error>
            Your account deletion is pending. Reports are private and publishing is disabled. Use
            “Review account deletion” below to finish.
          </Notice>
        </div>
      )}
      <div className="two-grid account-stack">
        <section className="card">
          <h2>GitHub connection</h2>
          <Badge accent>Signed in with GitHub</Badge>
          <p className="account-state">@{user.username}</p>
          <p>OAuth-authorized reports are labeled separately from public-data reports.</p>
          <a
            className="button secondary"
            href="https://github.com/settings/applications"
            target="_blank"
            rel="noreferrer"
          >
            Manage GitHub authorization ↗
          </a>
          <Button
            secondary
            onClick={() => {
              setAction('disconnect');
              setConfirmation('');
              setError('');
            }}
          >
            Disconnect stored authorization
          </Button>
          <Button secondary onClick={logout} disabled={busy}>
            Sign out
          </Button>
        </section>
        <section className="card">
          <h2>Sharing defaults</h2>
          <Badge>New reports: private</Badge>
          <p>
            Publishing is always an explicit action. Discovery listing requires a separate opt-in
            for each report.
          </p>
          <p>Manage visibility, public links, and discovery from each report’s sharing screen.</p>
          <ButtonLink href="/dashboard" secondary>
            Manage my reports
          </ButtonLink>
        </section>
      </div>
      <section className="card account-danger">
        <h2>Delete account and saved data</h2>
        <p>
          Permanently remove your account, saved reports, stored GitHub authorization, and public
          links. You’ll confirm your username before deletion.
        </p>
        <Button
          secondary
          onClick={() => {
            setAction('delete');
            setConfirmation('');
            setError('');
          }}
        >
          Review account deletion
        </Button>
      </section>
      {action && (
        <ConfirmDialog
          title={action === 'delete' ? 'Delete your account?' : 'Disconnect GitHub?'}
          onClose={() => {
            if (!busy) setAction(null);
          }}
        >
          <p>
            {action === 'delete'
              ? 'All saved reports and public links will be permanently removed. This action cannot be undone.'
              : 'This removes the encrypted GitHub token stored by this app and signs you out. Saved reports remain. To revoke the grant at GitHub too, use Manage GitHub authorization.'}
          </p>
          <label htmlFor="confirm-account">
            Type <strong>{user.username}</strong> to confirm
          </label>
          <input
            id="confirm-account"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
          {error && <Notice error>{error}</Notice>}
          <div className="actions">
            <Button secondary disabled={busy} onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button
              className="danger"
              disabled={busy || confirmation !== user.username}
              onClick={perform}
            >
              {busy ? 'Working…' : action === 'delete' ? 'Delete account' : 'Disconnect'}
            </Button>
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}
