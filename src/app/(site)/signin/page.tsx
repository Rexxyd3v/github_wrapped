import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Archive, LockKeyhole } from 'lucide-react';
import { MarkGithubIcon } from '@primer/octicons-react';
import { Notice } from '@/components/ui';
import { StickerCluster } from '@/components/page-sticker';

export const metadata = { title: 'Sign in' };

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <section className="signin-spread" aria-labelledby="signin-title">
      <div className="signin-intro">
        <p className="signin-kicker signal-pulse">Your private archive</p>
        <h1 id="signin-title">
          <span className="split-ink">Keep your years together.</span>
        </h1>
        <p>Save your annual reports, revisit past reports, and decide what to share.</p>
      </div>

      <div className="signin-access">
        <div className="sticker-heading">
          <MarkGithubIcon className="signin-github" size={32} aria-hidden="true" />
          <StickerCluster kinds={['terminal', 'archive', 'lock']} />
        </div>
        <h2>Connect your GitHub account</h2>
        <p>
          GitHub will ask you to approve access to your identity and email before returning you
          here.
        </p>
        {error && (
          <Notice error>
            {error === 'configuration'
              ? 'GitHub sign-in is not configured on this deployment yet. You can still create a replay with public data.'
              : 'Your GitHub account wasn’t connected. Authorization may have been cancelled or expired. Please try again.'}
          </Notice>
        )}
        <a className="button signin-primary" href="/auth/login">
          Continue to GitHub <ArrowUpRight size={18} aria-hidden="true" />
        </a>
        <Link className="signin-guest" href="/generate">
          Continue without signing in <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <p className="signin-legal">
          By continuing, you agree to our <Link href="/terms">terms</Link> and{' '}
          <Link href="/privacy">privacy policy</Link>.
        </p>
      </div>

      <div className="signin-notes">
        <div>
          <Archive size={19} aria-hidden="true" />
          <div>
            <h2>Keep every year in one place</h2>
            <p>Open your saved reports from your private archive.</p>
          </div>
        </div>
        <div>
          <LockKeyhole size={19} aria-hidden="true" />
          <div>
            <h2>Share when you’re ready</h2>
            <p>
              Reports stay private until you publish them. Sign-in does not grant access to private
              repository contents.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
