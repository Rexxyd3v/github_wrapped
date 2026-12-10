import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { AppError } from '../errors';
import { appOrigin, encryptToken, decryptToken } from './security';

export const OAUTH_COOKIE = 'wrapped-oauth';
export function beginOAuth() {
  const state = randomBytes(32).toString('base64url');
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID || '',
    redirect_uri: `${appOrigin()}/auth/callback`,
    scope: 'read:user user:email',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  return {
    url: url.toString(),
    cookie: encryptToken(JSON.stringify({ state, verifier, expires: Date.now() + 600_000 })),
  };
}
export function validateOAuthState(cookie: string | undefined, state: string | null) {
  if (!cookie || !state)
    throw new AppError(
      'The authorization request has expired. Start sign-in again.',
      400,
      'OAUTH_STATE',
    );
  try {
    const value = JSON.parse(decryptToken(cookie)) as {
      state: string;
      verifier: string;
      expires: number;
    };
    const actual = Buffer.from(state),
      expected = Buffer.from(value.state);
    if (
      value.expires < Date.now() ||
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected) ||
      !value.verifier
    )
      throw new Error();
    return value.verifier;
  } catch {
    throw new AppError(
      'This authorization request could not be verified. Start sign-in again.',
      400,
      'OAUTH_STATE',
    );
  }
}
interface GithubIdentity {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  type: string;
}
export async function exchangeGitHubCode(
  code: string,
  verifier: string,
  fetcher: typeof fetch = fetch,
) {
  const response = await fetcher('https://github.com/login/oauth/access_token', {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: verifier,
      redirect_uri: `${appOrigin()}/auth/callback`,
    }),
  });
  const data = (await response.json()) as { access_token?: string; error?: string };
  if (!response.ok || !data.access_token || data.error)
    throw new AppError('GitHub authorization failed. Please sign in again.', 401, 'GITHUB_AUTH');
  const profileResponse = await fetcher('https://api.github.com/user', {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${data.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'GitHub-Developer-Wrapped',
    },
  });
  if (!profileResponse.ok) throw new AppError('Your GitHub identity could not be verified.', 401);
  const profile = (await profileResponse.json()) as GithubIdentity;
  if (profile.type !== 'User' || !profile.id || !profile.login)
    throw new AppError('Sign in with an individual GitHub account.', 401);
  return { token: data.access_token, profile };
}
export async function firebaseIdToken(githubToken: string, fetcher: typeof fetch = fetch) {
  const response = await fetcher(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(process.env.FIREBASE_WEB_API_KEY || '')}`,
    {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestUri: `${appOrigin()}/auth/callback`,
        postBody: new URLSearchParams({
          access_token: githubToken,
          providerId: 'github.com',
        }).toString(),
        returnSecureToken: true,
      }),
    },
  );
  const data = (await response.json()) as { idToken?: string };
  if (!response.ok || !data.idToken)
    throw new AppError(
      'Firebase could not complete GitHub sign-in. Check the provider configuration.',
      401,
      'FIREBASE_AUTH',
    );
  return data.idToken;
}
