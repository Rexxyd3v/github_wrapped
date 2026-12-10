import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { firebaseAuth, SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/server/firebase';
import { appOrigin, encryptToken } from '@/lib/server/security';
import {
  validateOAuthState,
  exchangeGitHubCode,
  firebaseIdToken,
  OAUTH_COOKIE,
} from '@/lib/server/oauth';
import { reportsRepository } from '@/lib/server/repository';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const jar = await cookies();
  const oauthCookie = jar.get(OAUTH_COOKIE)?.value;
  jar.set(OAUTH_COOKIE, '', {
    path: '/auth',
    maxAge: 0,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  try {
    const code = query.get('code');
    if (!code || query.has('error')) throw new Error('Authorization cancelled');
    const verifier = validateOAuthState(oauthCookie, query.get('state'));
    const { token, profile } = await exchangeGitHubCode(code, verifier);
    const idToken = await firebaseIdToken(token);
    const auth = firebaseAuth(),
      decoded = await auth.verifyIdToken(idToken, true);
    const identities = decoded.firebase.identities['github.com'];
    if (
      decoded.firebase.sign_in_provider !== 'github.com' ||
      !identities?.includes(String(profile.id)) ||
      Date.now() / 1000 - decoded.auth_time > 300
    )
      throw new Error('Identity mismatch');
    const user = await reportsRepository().upsertAccount(
      {
        id: decoded.uid,
        username: profile.login,
        name: profile.name || profile.login,
        avatarUrl: profile.avatar_url,
      },
      String(profile.id),
      encryptToken(token),
    );
    const session = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE * 1000 });
    jar.set(SESSION_COOKIE, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    });
    return NextResponse.redirect(
      `${appOrigin()}${user.deletionPending ? '/account' : '/dashboard'}`,
    );
  } catch {
    return NextResponse.redirect(`${appOrigin()}/signin?error=authorization`);
  }
}
