import { ButtonLink, Brand } from '@/components/ui';
export default function NotFound() {
  return (
    <main id="main" className="error-page">
      <Brand />
      <h1>This report isn’t available.</h1>
      <p>
        The link may be private, revoked, deleted, or incorrect. Private reports are only available
        to their owner.
      </p>
      <ButtonLink href="/generate">Create your own Wrapped</ButtonLink>
    </main>
  );
}
