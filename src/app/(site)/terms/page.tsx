import { Badge, Notice } from '@/components/ui';
export const metadata = { title: 'Terms of service' };
export default function Terms() {
  return (
    <div className="prose">
      <div className="page-heading">
        <Badge>Terms of service</Badge>
        <h1>A few ground rules.</h1>
        <p>Effective December 9, 2026</p>
      </div>
      {!process.env.OPERATOR_NAME && (
        <Notice>
          The deployment operator must complete and review these terms before public launch.
        </Notice>
      )}
      <section>
        <h2>Using the platform</h2>
        <p>
          Git Wrapped is provided by {process.env.OPERATOR_NAME || 'the deployment operator'}.
          Generate reports for valid GitHub usernames using available data. Keep your account secure
          and use the sharing features responsibly. You do not need to pay to use the initial
          version of this service.
        </p>
      </section>
      <section>
        <h2>Accuracy and availability</h2>
        <p>
          Reports depend on GitHub API availability, permissions, and accessible historical data.
          Unavailable metrics are identified. Repository language statistics and star counts are
          snapshots taken at generation time, not a reconstruction of historical state. This service
          does not promise complete activity coverage or uninterrupted availability. No activity
          score is a measure of a developer’s worth.
        </p>
      </section>
      <section>
        <h2>Your content and public sharing</h2>
        <p>
          You choose whether to publish a report or list it in discovery. A public report link can
          be viewed without signing in. You can revoke it or delete the report through your account.
          Downloaded images and copies held by recipients cannot be recalled. You remain responsible
          for how you use and share reports.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Do not bypass access controls or rate limits, access another user’s private reports,
          misuse authorization, impersonate developers, harass people using activity statistics, or
          overload this service. We may restrict access to prevent abuse.
        </p>
      </section>
      <section>
        <h2>Accounts and deletion</h2>
        <p>
          You can disconnect your authorization or delete your account. Deletion removes saved
          reports and public links from the active application database. Revoking the application on
          GitHub is a separate action available in GitHub settings.
        </p>
      </section>
      <section>
        <h2>Independent service</h2>
        <p>
          Git Wrapped is not affiliated with GitHub or Spotify. GitHub’s own terms apply to its
          APIs and data. The service is provided as available, subject to applicable consumer
          protection law. The operator should obtain jurisdiction-specific legal review before
          public launch.
        </p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          {process.env.PRIVACY_CONTACT ||
            'The deployment operator must publish a contact address before launch.'}
        </p>
      </section>
    </div>
  );
}
