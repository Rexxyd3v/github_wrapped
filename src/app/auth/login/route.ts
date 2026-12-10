import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { authConfigured } from '@/lib/server/firebase';
import { storageConfigured } from '@/lib/server/database';
import { appOrigin } from '@/lib/server/security';
import { rateLimit } from '@/lib/server/rate-limit';
import { beginOAuth, OAUTH_COOKIE } from '@/lib/server/oauth';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    if (!authConfigured() || !storageConfigured())
      return NextResponse.redirect(`${appOrigin()}/signin?error=configuration`);
    await rateLimit(request, 'login', 20, 900);
    const { url, cookie } = beginOAuth();
    (await cookies()).set(OAUTH_COOKIE, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 600,
    });
    return NextResponse.redirect(url);
  } catch {
    return NextResponse.redirect(`${appOrigin()}/signin?error=authorization`);
  }
}
