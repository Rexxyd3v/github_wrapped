import { requireUser } from '@/lib/server/firebase';
import { assertOrigin, readJson, verifyReport } from '@/lib/server/security';
import { json, handleError } from '@/lib/server/http';
import { saveSchema } from '@/lib/validation';
import { AppError } from '@/lib/errors';
import { reportsRepository, DuplicateReportError } from '@/lib/server/repository';
export async function GET() {
  try {
    const user = await requireUser();
    return json({ reports: await reportsRepository().listOwned(user.id) });
  } catch (error) {
    return handleError(error);
  }
}
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const user = await requireUser();
    const input = saveSchema.parse(await readJson(request));
    const report = verifyReport(input.receipt);
    if (report.source === 'oauth' && report.username.toLowerCase() !== user.username.toLowerCase())
      throw new AppError('This authorized report belongs to another account.', 403);
    const result = await reportsRepository().save(user.id, report, input.regenerate);
    return json({ report: result.report }, result.replaced ? 200 : 201);
  } catch (error) {
    if (error instanceof DuplicateReportError)
      return json({ error: error.message, code: error.code, existingId: error.existingId }, 409);
    return handleError(error);
  }
}
