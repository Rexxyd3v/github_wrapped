import Link from 'next/link';
import { ArrowUpRight, Eye, Link2, LockKeyhole } from 'lucide-react';
import { Discovery } from '@/components/discovery';

export const metadata = { title: 'Explore the public archive' };

export default function Explore() {
  return (
    <div className="explore-page">
      <header className="explore-intro">
        <h1>
          <span className="split-ink split-ink-violet">The public archive.</span>
        </h1>
        <p>Find annual GitHub reports that developers chose to publish and list.</p>
      </header>

      <div className="explore-spread">
        <Discovery />
        <aside className="explore-guide" aria-labelledby="sharing-title">
          <h2 id="sharing-title">Who can see a report?</h2>
          <dl>
            <div>
              <dt>
                <Eye size={17} aria-hidden="true" /> Listed
              </dt>
              <dd>Anyone can find it here.</dd>
            </div>
            <div>
              <dt>
                <Link2 size={17} aria-hidden="true" /> Unlisted
              </dt>
              <dd>Anyone with the link can open it.</dd>
            </div>
            <div>
              <dt>
                <LockKeyhole size={17} aria-hidden="true" /> Private
              </dt>
              <dd>Only the owner can open it.</dd>
            </div>
          </dl>
          <Link href="/about#how-it-works">
            How reports work <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
