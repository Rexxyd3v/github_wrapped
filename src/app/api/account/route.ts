import { z } from 'zod';
import { requireUser, clearSession, firebaseAuth } from '@/lib/server/firebase';
import { reportsRepository } from '@/lib/server/repository';
import { assertOrigin, readJson } from '@/lib/server/security';
import { json, handleError } from '@/lib/server/http';
import { AppError } from '@/lib/errors';
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const user = await requireUser();
    const input = z
      .object({ action: z.enum(['disconnect', 'delete']), confirmation: z.string() })
      .parse(await readJson(request));
    if (input.confirmation !== user.username)
      throw new AppError('Type your GitHub username to confirm.');
    const repository = reportsRepository();
    if (input.action === 'delete') {
      await repository.prepareDeletion(user.id);
      try {
        await firebaseAuth().deleteUser(user.id);
      } catch (error) {
        if ((error as { code?: string }).code !== 'auth/user-not-found')
          throw new AppError(
            'Your reports are private, but account deletion is incomplete. Please try again.',
            503,
            'DELETION_PENDING',
          );
      }
      await repository.deleteAccount(user.id);
    } else {
      await repository.disconnect(user.id);
      await firebaseAuth().revokeRefreshTokens(user.id);
    }
    await clearSession();
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
