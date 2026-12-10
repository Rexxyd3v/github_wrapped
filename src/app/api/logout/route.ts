import { clearSession, currentUser, firebaseAuth } from '@/lib/server/firebase';
import { assertOrigin } from '@/lib/server/security';
import { json, handleError } from '@/lib/server/http';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const user = await currentUser();
    if (user) await firebaseAuth().revokeRefreshTokens(user.id);
    await clearSession();
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
