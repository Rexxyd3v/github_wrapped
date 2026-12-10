'use client';
import { Button, ButtonLink } from '@/components/ui';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="error-page">
      <h1>Let’s try that again.</h1>
      <p>Something interrupted this request. Your saved reports are still in your archive.</p>
      <div className="actions">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/" secondary>
          Back home
        </ButtonLink>
      </div>
    </div>
  );
}
