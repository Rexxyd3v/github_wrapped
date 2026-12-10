import { describe, it, expect, vi } from 'vitest';
import { createHash } from 'node:crypto';
import {
  beginOAuth,
  validateOAuthState,
  exchangeGitHubCode,
  firebaseIdToken,
} from '@/lib/server/oauth';

describe('server-side GitHub and Firebase authentication', () => {
  it('binds the callback to a single OAuth state and S256 PKCE verifier', () => {
    const flow = beginOAuth(),
      url = new URL(flow.url);
    const verifier = validateOAuthState(flow.cookie, url.searchParams.get('state'));
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(
      createHash('sha256').update(verifier).digest('base64url'),
    );
    expect(url.searchParams.get('scope')).not.toContain('repo');
    expect(() => validateOAuthState(flow.cookie, 'forged-state')).toThrow();
    expect(() => validateOAuthState(undefined, url.searchParams.get('state'))).toThrow();
  });
  it('rejects expired authorization cookies', () => {
    vi.useFakeTimers();
    const flow = beginOAuth();
    vi.advanceTimersByTime(601_000);
    expect(() =>
      validateOAuthState(flow.cookie, new URL(flow.url).searchParams.get('state')),
    ).toThrow();
    vi.useRealTimers();
  });
  it('exchanges the GitHub code and verifies the actual provider identity on the server', async () => {
    const requests: { url: string; body: string }[] = [];
    const fetcher = vi.fn(async (url, init) => {
      requests.push({ url: String(url), body: String(init?.body || '') });
      return String(url).includes('access_token')
        ? Response.json({ access_token: 'test-github-token' })
        : Response.json({
            id: 123,
            login: 'a-developer',
            name: 'A developer',
            avatar_url: '',
            type: 'User',
          });
    }) as typeof fetch;
    const result = await exchangeGitHubCode('test-code', 'test-verifier', fetcher);
    expect(result.profile.login).toBe('a-developer');
    expect(JSON.parse(requests[0].body).code_verifier).toBe('test-verifier');
    expect(requests[1].url).toBe('https://api.github.com/user');
  });
  it('passes the provider credential to Firebase without a browser OAuth SDK', async () => {
    const fetcher = vi.fn(async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      expect(new URLSearchParams(body.postBody).get('providerId')).toBe('github.com');
      expect(new URLSearchParams(body.postBody).get('access_token')).toBe('test-github-token');
      expect(body.returnSecureToken).toBe(true);
      return Response.json({ idToken: 'test-firebase-id-token' });
    }) as typeof fetch;
    expect(await firebaseIdToken('test-github-token', fetcher)).toBe('test-firebase-id-token');
  });
  it('does not accept a failed Firebase provider exchange', async () => {
    await expect(
      firebaseIdToken(
        'invalid-token',
        vi.fn(async () =>
          Response.json({ error: { message: 'INVALID_IDP_RESPONSE' } }, { status: 400 }),
        ) as typeof fetch,
      ),
    ).rejects.toMatchObject({ code: 'FIREBASE_AUTH' });
  });
});
