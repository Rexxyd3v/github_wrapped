import { requireUser } from '@/lib/server/firebase';
import { reportsRepository } from '@/lib/server/repository';
import { assertOrigin, readJson } from '@/lib/server/security';
import { json, handleError } from '@/lib/server/http';
import { uuidSchema, visibilitySchema } from '@/lib/validation';
type Context = { params: Promise<{ id: string }> };
async function actor(context: Context) {
  const { id } = await context.params;
  uuidSchema.parse(id);
  return { id, user: await requireUser() };
}
export async function GET(_request: Request, context: Context) {
  try {
    const { id, user } = await actor(context);
    return json({ report: await reportsRepository().getOwned(user.id, id) });
  } catch (error) {
    return handleError(error);
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    assertOrigin(request);
    const { id, user } = await actor(context);
    const input = visibilitySchema.parse(await readJson(request));
    return json({
      report: await reportsRepository().setSharing(user.id, id, input.visibility, input.listed),
    });
  } catch (error) {
    return handleError(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    assertOrigin(request);
    const { id, user } = await actor(context);
    await reportsRepository().deleteOwned(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
