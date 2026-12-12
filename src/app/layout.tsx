import type { Metadata } from 'next';
import './globals.css';
import './experience.css';
import './landing-layout.css';
import './signal-edition.css';
import './annual-layout.css';
import './site-shell.css';
import './story-motion.css';
import './page-stickers.css';
import './explore.css';
import './about.css';
import './edition-motion.css';
import './report-gallery.css';
import './create.css';
import './report-tools.css';
import { SessionProvider } from '@/components/session';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'http://localhost:3000'),
  title: { default: 'Git Wrapped — Your year in code', template: '%s · Git Wrapped' },
  icons: {
    icon: { url: '/git-wrapped-octocat.svg?v=2', type: 'image/svg+xml', sizes: 'any' },
  },
  description:
    'Replay a year of GitHub commits, projects, and languages in a story you can save or share.',
  openGraph: {
    title: 'Git Wrapped — Your year in code',
    description: 'Every developer has a story. Discover yours.',
    type: 'website',
  },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="effects-root">
          <SessionProvider>{children}</SessionProvider>
        </div>
      </body>
    </html>
  );
}
