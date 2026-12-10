'use client';
import { useReport } from '@/components/use-report';
import { Story } from '@/components/story';
import { Brand, ButtonLink } from '@/components/ui';
import { StarAccents } from '@/components/star-sticker';
export function WrappedStory({ id }: { id: string }) {
  const { envelope, loading, error } = useReport(id);
  if (loading)
    return (
      <main id="main" className="loading-screen">
        <StarAccents />
        <Brand />
        <p className="muted">Opening your story…</p>
      </main>
    );
  if (error || !envelope)
    return (
      <main id="main" className="error-page">
        <StarAccents />
        <h1>This chapter isn’t available.</h1>
        <p>{error}</p>
        <div className="actions">
          <ButtonLink href="/generate">Generate a Wrapped</ButtonLink>
          <ButtonLink href="/signin" secondary>
            Sign in
          </ButtonLink>
        </div>
      </main>
    );
  return (
    <Story report={envelope.report} summaryHref={`/report/${id}`} exitHref={`/report/${id}`} />
  );
}
