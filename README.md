# Git Wrapped

A public developer Wrapped platform built with **Next.js, Firebase Authentication, and TiDB**. The landing page uses a vivid Wrapped-inspired lime, purple, and pink palette with GSAP hero reveals and a pinned, scroll-driven card stack. Cards begin together in the center, then emerge from behind and move forward in depth as you scroll; scrolling up reverses the sequence. Other screens retain refined system typography and softer surfaces. Pausing effects or enabling reduced motion restores a static presentation without pinning. The original Figma file is an earlier design reference; the current code contains the latest visual direction.

## Run locally

Requires Node.js 22.13+ (Node 24 recommended) and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

On PowerShell use `Copy-Item .env.example .env.local` and `npm.cmd` if your shell restricts `npm.ps1`. Open http://localhost:3000.

Anonymous generation, nine story chapters, and PNG export use available public GitHub data without requiring an account. Authentication, archives, and publishing require Firebase and TiDB. Missing configuration is reported honestly; there is no simulated login or database.

## Firebase Authentication

1. Create a Firebase project and enable **Authentication → Sign-in method → GitHub**.
2. In Project settings, obtain the project ID and Web API key. Set `FIREBASE_PROJECT_ID` and `FIREBASE_WEB_API_KEY` in `.env.local`.
3. Generate a service-account private key under Project settings → Service accounts. Set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` from it. The private-key value can use escaped `\n` line breaks. Alternatively provide `GOOGLE_APPLICATION_CREDENTIALS` as a secure server-side file path. Never commit the service account.
4. Add `localhost` and your production hostname to Firebase Authentication's authorized domains. Ensure the Identity Toolkit API is enabled for the project.
5. Create a GitHub OAuth App and set its authorization callback to **`http://localhost:3000/auth/callback`** in development, or **`https://YOUR_DOMAIN/auth/callback`** in production. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` on the server. Configure the same client ID/secret in Firebase's GitHub provider settings.

This application deliberately uses a **manual server-side OAuth flow**. GitHub returns to the app's `/auth/callback`, not Firebase's hosted `__/auth/handler`. The server checks an encrypted, expiring OAuth state cookie, exchanges the code with S256 PKCE, fetches the GitHub identity, and submits the provider credential to Firebase's `accounts:signInWithIdp` REST endpoint. It verifies the Firebase ID token and matching GitHub provider ID, then issues a five-day HTTP-only Firebase session cookie. GitHub access tokens and Firebase ID/refresh tokens are never returned to frontend code.

Every private API verifies the Firebase session, including revocation, with the Admin SDK. The GitHub username comes from the server-verified provider profile stored in TiDB, never from a browser-supplied owner ID. Logout revokes existing Firebase sessions. Reauthentication is required after the session expires.

References: [Firebase session cookies](https://firebase.google.com/docs/auth/admin/manage-cookies), [Firebase Auth REST API](https://firebase.google.com/docs/reference/rest/auth/), [GitHub OAuth and PKCE](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).

## TiDB

1. Create a TiDB Cloud database using a supported modern TiDB version (6.6+). In its Connect panel, get the host, port, username, and password.
2. Create a database, for example `github_wrapped`. Set `TIDB_HOST`, `TIDB_PORT` (usually `4000`), `TIDB_USER`, `TIDB_PASSWORD`, and `TIDB_DATABASE`.
3. Apply the idempotent schema:

```sh
npm run db:migrate
```

The migration in `tidb/migrations/001_initial.sql` creates `users`, `reports`, `github_credentials`, `report_cache`, and `rate_limits`. The migration command loads `.env.local` and uses a TLS connection with certificate verification. It creates missing tables; it does not drop or rewrite existing tables. If your database already contains unrelated tables with these names, use a separate database.

The app uses the standard Node.js `mysql2` driver and a small connection pool with a bounded queue. TLS 1.2+ and certificate verification are mandatory. It runs in the Node.js runtime, not the Edge runtime.

**TiDB ownership model:** all database access is server-only. There is no browser database SDK, public database credential, PostgreSQL RLS, or public SQL RPC. The repository applies a verified Firebase UID to every private report operation. Public reads require a published share ID and an active account. Discovery additionally requires explicit listing. Use a dedicated runtime database user with only SELECT/INSERT/UPDATE/DELETE on these application tables; use a separate migration credential for DDL.

Saving, replacing, sharing, and account deletion use transactions and owner-row locks. A unique `(user_id, github_username, year)` key prevents duplicate archives. The database rate limiter uses a locked bucket row, so quotas are shared across server instances.

References: [TiDB with Next.js and mysql2](https://docs.pingcap.com/developer/dev-guide-sample-application-nextjs/), [TiDB TLS](https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/).

## Required security settings

Generate a stable 32-byte encryption key and a rate-limit salt:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the first as `TOKEN_ENCRYPTION_KEY` and the second as `RATE_LIMIT_SALT`. The key protects provider tokens with AES-256-GCM and signs report receipts. Use the same key on every server instance. Rotating it invalidates pending receipts and stored GitHub tokens; users can reconnect GitHub.

Set `APP_URL` to the exact app origin. Every JSON mutation validates the origin, payload size, and input. Session and OAuth cookies are HTTP-only and SameSite=Lax, with Secure enabled in production. Only set `TRUST_PROXY=true` behind a trusted proxy that overwrites forwarding headers. Vercel is recognized automatically. Production generation requires TiDB for shared rate limits; memory fallback is development-only.

## Optional public GitHub token

Set `GITHUB_TOKEN` to a dedicated server-side token with **no access to private repositories**. This enables anonymous public GraphQL calendars and raises GitHub API limits. Do not use an organization administrator token. Your own optional GitHub authorization can generate an authorized report only for your connected username. Authorized results never enter the shared public cache. No `repo` OAuth scope is requested.

## Data accuracy

- GraphQL returns available yearly commits, opened PRs/issues, calendar activity, and contribution patterns. GitHub contribution rules apply. Monthly totals describe all calendar contributions, not just commits.
- Without a token, REST author-date commit search and creation-date issue/PR search provide public totals. Incomplete search results remain unavailable. Calendars, active days, monthly activity, and most-active repository are not synthesized.
- Repository, star, fork, and language summaries are current snapshots of public owned repositories created by the selected period, not reconstructed historical year-end values. GraphQL covers up to 100 recently updated repositories and 10 languages each; REST covers up to 300. Limits appear in each report.
- Language percentages use code bytes in GraphQL and primary-language repository counts in REST. Neither measures coding time. Missing values are `null`, distinct from measured zero.
- Current-year reports are explicitly in progress and use UTC boundaries.
- Reports are generated from available public GitHub data or your optional GitHub authorization.

## Reports and privacy

`/generate` accepts any valid developer username. `/wrapped/:id` presents nine manually navigated chapters with keyboard controls. `/report/:id` offers 1080 × 1920 PNG export, saving, publication/revocation, and a separate discovery checkbox. `/dashboard` and `/archive` contain personal reports; `/account` manages the connection and account deletion. `/explore` lists opted-in public reports. `/w/:shareId` and its `/story` route work without login.

Unsaved reports remain in the current browser tab's session storage. The dashboard links back to a pending report after sign-in. A 24-hour server-signed receipt prevents forged statistics from being saved. Explicitly replacing a saved report makes it private and revokes the old link. Making a report private removes its share ID; republishing creates a new URL. Logout clears local reports.

Disconnecting removes the encrypted GitHub token and revokes Firebase sessions. Revoke the GitHub application grant separately in GitHub settings. Account deletion first marks the account pending, hides all public reports, and removes provider credentials; it then deletes the Firebase user and TiDB data. Pending accounts cannot save or publish. If an external deletion step fails, retry; operators should monitor and resolve pending deletions, including a rare final TiDB cleanup failure after Firebase deletion.

Configure `OPERATOR_NAME` and `PRIVACY_CONTACT` and review the legal pages before public launch. Firebase hosts authentication; TiDB hosts application data; GitHub supplies activity data. There are no advertising or analytics SDKs in the app.

## Deploy

1. Apply the TiDB schema and configure Firebase/GitHub before enabling account features.
2. Deploy with Vercel's Next.js preset or another Node.js host. Add all server environment variables and use HTTPS for `APP_URL`.
3. Set the production GitHub OAuth callback to `APP_URL/auth/callback`. Add the production domain to Firebase authorized domains. Separate staging and production credentials/projects.
4. Run the checks below, then verify hosted sign-in, save, publish, public viewing, discovery, revocation, and deletion with test accounts.
5. `vercel.json` gives generation a 60-second handler timeout. Ensure the plan supports it.

Maintain expired cache and rate-limit rows with a scheduled database maintenance job, for example `DELETE FROM report_cache WHERE expires_at < ...` using UTC epoch milliseconds. Do not retain raw IP addresses. Add trusted edge rate limiting for high-volume read traffic. Payment is not required; future entitlements can be enforced server-side.

## Checks

```sh
npm run typecheck
npm test
npm run build
npm run format:check
npx playwright install chromium
npm run test:e2e
```

Unit tests cover input validation, encryption, tampered receipts, OAuth state/PKCE, Firebase credential exchange, honest GitHub metrics, and private-name filtering. Repository tests execute owner-scoped SQL using a SQLite test adapter with documented MySQL syntax translations. They test owner isolation, duplicate handling, listing, revocation, replacement, pending deletion, and cleanup. **They do not claim to exercise hosted TiDB, TLS, concurrent MySQL row locking, or live Firebase.** Those require configured external services. No cloud credentials are bundled with this source.

Browser checks cover desktop/mobile layouts, story navigation, actual PNG downloads and dimensions, private access rejection, origin checks, and honest unconfigured states. Set `LIVE_GITHUB_TEST=1` to also generate a real `octocat` report through the form; that consumes API quota.

## Structure

```
src/app/             Pages and API handlers
src/components/      UI, story, archive, share, image export
src/lib/server/      Firebase, GitHub OAuth/API, TiDB repository, security
tidb/migrations/     MySQL-compatible schema
scripts/migrate.mjs  TLS migration runner
tests/               Unit, SQL repository, and browser checks
```
