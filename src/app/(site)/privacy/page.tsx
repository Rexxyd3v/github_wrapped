import { Badge, Notice } from '@/components/ui';
export const metadata = { title: 'Privacy policy' };
export default function Privacy() {
  const configured = !!(process.env.OPERATOR_NAME && process.env.PRIVACY_CONTACT);
  return (
    <div className="prose">
      <div className="page-heading">
        <Badge>Privacy policy</Badge>
        <h1>Your data, explained.</h1>
        <p>Effective December 9, 2026</p>
      </div>
      {!configured && (
        <Notice>
          This deployment’s operator and privacy contact have not been configured. Those details
          must be supplied before public launch.
        </Notice>
      )}
      <section>
        <h2>Who operates this service</h2>
        <p>
          {process.env.OPERATOR_NAME || 'The deployment operator'} operates Git Wrapped.{' '}
          {process.env.PRIVACY_CONTACT
            ? `Privacy requests: ${process.env.PRIVACY_CONTACT}.`
            : 'The deployment operator must publish a privacy contact before launch.'}
        </p>
      </section>
      <section>
        <h2>What we collect</h2>
        <p>
          Reports contain a GitHub username, public profile information, the selected year, and
          available contribution and repository statistics. Signing in also creates an account using
          your GitHub identity and email through Firebase Authentication. Your report explains
          whether it uses public data or your GitHub authorization.
        </p>
      </section>
      <section>
        <h2>Authorization and security</h2>
        <p>
          GitHub access tokens are processed on the server and stored encrypted. Session cookies are
          HTTP-only. Tokens and email addresses are never added to reports or public discovery. We
          request identity scopes, without requesting private-repository access. Infrastructure
          providers may process request logs under their own retention policies.
        </p>
      </section>
      <section>
        <h2>Saving and sharing</h2>
        <p>
          Unsaved reports remain in your browser tab’s session storage. Saved reports begin private.
          Publishing creates a publicly viewable URL. Discovery listing is a separate opt-in. Anyone
          with a public link can view the report, and recipients may retain screenshots or
          downloads. Revoking a link stops future access through this service.
        </p>
      </section>
      <section>
        <h2>Storage and retention</h2>
        <p>
          Saved reports and encrypted GitHub authorization remain until you delete them, disconnect
          authorization, or delete your account. Public-data API responses are cached for one hour.
          Rate-limit buckets use hashed request identifiers. Expired buckets and caches are
          inaccessible and may remain physically stored until operator cleanup. Firebase handles
          authentication; TiDB stores application data; GitHub supplies activity data. Vercel may
          host the deployment.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>
          Delete individual reports, revoke public links, disconnect stored authorization, or delete
          your account from account settings. Account deletion removes saved reports and public
          links. You may also revoke the application grant directly in GitHub’s application
          settings. Provider backups follow the deployment operator’s provider agreements.
        </p>
      </section>
      <section>
        <h2>Cookies and analytics</h2>
        <p>
          This application uses essential authentication cookies and browser session storage. The
          source application does not include advertising or third-party analytics. The operator
          must update this policy if they add additional processing.
        </p>
      </section>
    </div>
  );
}
