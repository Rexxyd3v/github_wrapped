import { currentUser, authConfigured } from '@/lib/server/firebase';
import { storageConfigured } from '@/lib/server/database';
import { json, handleError } from '@/lib/server/http';
export async function GET() {
  try {
    return json({
      user: await currentUser(),
      authConfigured: authConfigured(),
      storageConfigured: storageConfigured(),
    });
  } catch (e) {
    return handleError(e);
  }
}
