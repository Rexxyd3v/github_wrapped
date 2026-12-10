import { Suspense } from 'react';
import { Database, LockKeyhole } from 'lucide-react';
import { GenerateForm } from '@/components/generate-form';
export const metadata = { title: 'Generate your Wrapped' };
export default function GeneratePage() {
  return (
    <div className="create-page">
      <header className="page-heading create-heading">
        <h1>
          <span className="split-ink">Create your Wrapped.</span>
        </h1>
      </header>
      <div className="create-workbench">
        <Suspense
          fallback={
            <p className="create-form" role="status">
              Loading report options…
            </p>
          }
        >
          <GenerateForm />
        </Suspense>
        <aside className="create-notes" aria-label="Report data and privacy">
          <div>
            <Database size={17} aria-hidden="true" />
            <section>
              <h2>Data from GitHub</h2>
              <p>Commits, languages, and activity from the selected year, where GitHub has data.</p>
            </section>
          </div>
          <div>
            <LockKeyhole size={17} aria-hidden="true" />
            <section>
              <h2>Sharing is optional</h2>
              <p>
                Watch or download your Wrapped as a guest. Sign in from the finished report to save
                or publish it.
              </p>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
