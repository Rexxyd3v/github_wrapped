import 'server-only';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { cookies } from 'next/headers';
import { AppError } from '../errors';
import type { SessionUser } from '../types';
import { storageConfigured } from './database';
import { reportsRepository } from './repository';

export const SESSION_COOKIE = 'wrapped-session';
export const SESSION_MAX_AGE = 5 * 24 * 60 * 60;
export const authConfigured = () =>
  Boolean(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_WEB_API_KEY &&
    ((process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS) &&
    process.env.GITHUB_CLIENT_ID &&
    process.env.GITHUB_CLIENT_SECRET &&
    process.env.TOKEN_ENCRYPTION_KEY,
  );
export function firebaseAuth() {
  if (!authConfigured())
    throw new AppError(
      'Firebase sign-in is not configured yet. You can still generate a public-data report.',
      503,
      'CONFIGURATION',
    );
  const app =
    getApps()[0] ||
    initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID,
      ...(process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
        ? {
            credential: cert({
              projectId: process.env.FIREBASE_PROJECT_ID,
              clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
              privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
            }),
          }
        : {}),
    });
  return getAuth(app);
}
export async function currentUser(): Promise<SessionUser | null> {
  if (!authConfigured() || !storageConfigured()) return null;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  let uid: string;
  try {
    uid = (await firebaseAuth().verifySessionCookie(cookie, true)).uid;
  } catch {
    return null;
  }
  const account = await reportsRepository().getAccount(uid);
  if (!account) return null;
  return {
    id: account.id,
    username: account.username,
    name: account.name,
    avatarUrl: account.avatarUrl,
    deletionPending: account.deletionPending,
  };
}
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new AppError('Sign in with GitHub to continue.', 401, 'UNAUTHENTICATED');
  return user;
}
export async function clearSession() {
  (await cookies()).set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
