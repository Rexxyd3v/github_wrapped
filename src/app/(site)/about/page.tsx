import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Database, LockKeyhole } from 'lucide-react';
import { ButtonLink } from '@/components/ui';

export const metadata = { title: 'About' };

const steps = [
  {
    title: 'Choose a profile and year',
    description: 'Enter any valid GitHub username and select the year you want to revisit.',
  },
  {
    title: 'Generate a report',
    description: 'Git Wrapped gathers available activity from GitHub.',
  },
  {
    title: 'Explore your nine chapters',
    description: 'Revisit your commits, languages, repositories, and activity over the year.',
  },
  {
    title: 'Keep or share your Wrapped',
    description:
      'Download your image without signing in. Sign in if you want to save or publish the report.',
  },
];

export default function About() {
  return (
    <div className="about-page">
      <header className="about-intro">
        <h1>
          <span className="split-ink">
            A year of work.
            <br />A story that’s yours.
          </span>
        </h1>
        <div className="about-intro-copy">
          <p>
            Git Wrapped turns available GitHub activity into a year in review you can keep or share.
          </p>
          <ButtonLink href="/generate" arrow>
            Create your Wrapped
          </ButtonLink>
        </div>
      </header>

      <div className="about-spread">
        <section id="how-it-works" className="about-flow" aria-labelledby="how-title">
          <div className="about-flow-header">
            <h2 id="how-title">How it works</h2>
            <span>From profile to report</span>
          </div>
          <ol>
            {steps.map(({ title, description }) => (
              <li key={title}>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="about-notes" aria-labelledby="about-notes-title">
          <h2 id="about-notes-title">Data and privacy</h2>
          <section>
            <Database size={18} aria-hidden="true" />
            <div>
              <h3>Where your stats come from</h3>
              <p>
                Reports use public GitHub data by default. Contribution calendars are available when
                the service has GitHub GraphQL access through its own token or your optional
                authorization.
              </p>
              <p>
                Each report identifies its source and marks unavailable stats. Language breakdowns
                describe repositories rather than hours worked.
              </p>
            </div>
          </section>
          <section>
            <LockKeyhole size={18} aria-hidden="true" />
            <div>
              <h3>Private by default</h3>
              <p>
                Saving keeps your report private. You can create a public link and decide separately
                whether the report appears in Explore.
              </p>
              <Link href="/privacy">
                Privacy policy <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </aside>
      </div>

      <footer className="about-footnote">
        <p>
          Git Wrapped is an independent project. Contribution activity never measures your value as
          a developer.
        </p>
        <Link href="/explore">
          Explore public reports <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </footer>
    </div>
  );
}
