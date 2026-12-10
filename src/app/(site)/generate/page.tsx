import { Suspense } from 'react';
import { GenerateForm } from '@/components/generate-form';
export const metadata = { title: 'Generate your Wrapped' };
export default function GeneratePage() {
  return (
    <>
      <div className="page-heading">
        <h1>
          <span className="split-ink">Create your Wrapped.</span>
        </h1>
        <p>Choose a GitHub username and the year you want to revisit.</p>
      </div>
      <Suspense fallback={<p>Loading your preferences…</p>}>
        <GenerateForm />
      </Suspense>
    </>
  );
}
