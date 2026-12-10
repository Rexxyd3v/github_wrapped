import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ButtonLink } from '@/components/ui';
import { LandingExperience } from '@/components/landing-experience';
import { AnnualSignalBand } from '@/components/annual-signal-band';
import { StickerCluster } from '@/components/page-sticker';
import { StarSticker } from '@/components/star-sticker';
import { FeaturedReports } from '@/components/report-gallery';
import { currentWrappedYear } from '@/lib/validation';
import { HomeExperience } from '@/components/home-experience';

const chapters = [
  ['02', 'Commits', 'Your commit count for the year.'],
  ['03', 'Languages', 'The languages in your repositories.'],
  ['06', 'Momentum', 'Your most active month.'],
  ['07', 'Calendar', 'Your GitHub contributions by day.'],
] as const;

export default function Home() {
  const year = currentWrappedYear();
  return (
    <HomeExperience>
      <LandingExperience>
        <section className="annual-front" aria-labelledby="annual-title">
          <div className="annual-title">
            <p className="signal-pulse">The developer annual</p>
            <StarSticker shape="offset" />
            <h1 id="annual-title">
              <span className="annual-title-line split-ink">Your year</span>{' '}
              <span className="annual-title-line split-ink">in code.</span>
            </h1>
          </div>
          <div className="annual-spread">
            <div className="annual-print">
              <section className="annual-build" aria-labelledby="annual-build-title">
                <p className="annual-build-label">How it works</p>
                <StarSticker shape="classic" />
                <h2 id="annual-build-title">Build your report</h2>
                <ol>
                  <li>
                    <strong>Enter a GitHub username</strong>
                    <span>Use your profile or any public one.</span>
                  </li>
                  <li>
                    <strong>Choose a year</strong>
                    <span>Go back to a past year or review the current one.</span>
                  </li>
                  <li>
                    <strong>Open your Wrapped</strong>
                    <span>Explore available activity, then save or share your report.</span>
                  </li>
                </ol>
              </section>
            </div>
            <div className="annual-entry">
              <div className="annual-issue">
                <span>Current year · In progress</span>
                <strong className="split-ink">{year}</strong>
                <StarSticker shape="flare" />
              </div>
              <div className="annual-entry-copy">
                <div className="sticker-heading">
                  <h2>See what you shipped.</h2>
                  <StickerCluster kinds={['terminal', 'calendar', 'build']} />
                </div>
              </div>
              <div className="annual-actions">
                <ButtonLink href="/generate">
                  Generate my Wrapped <ArrowUpRight size={18} aria-hidden="true" />
                </ButtonLink>
                <small>Free to create. No sign-in needed.</small>
              </div>
            </div>
          </div>
        </section>

        <section className="annual-index" aria-labelledby="index-title">
          <div className="annual-section-intro">
            <StarSticker shape="offset" />
            <h2 id="index-title">Inside the report</h2>
            <Link className="annual-link" href="/about#how-it-works">
              How reports work <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <AnnualSignalBand />
          </div>
          <ol className="annual-chapter-list">
            {chapters.map(([number, title, description]) => (
              <li key={number} className="annual-chapter-row">
                <span className="annual-chapter-number">{number}</span>
                <strong>{title}</strong>
                <span className="annual-chapter-note">{description}</span>
              </li>
            ))}
          </ol>
        </section>
        <FeaturedReports />
      </LandingExperience>
    </HomeExperience>
  );
}
