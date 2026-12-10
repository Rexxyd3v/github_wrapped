import { generationSchema } from '@/lib/validation';
import { assertOrigin, readJson, signReport } from '@/lib/server/security';
import { handleError, json } from '@/lib/server/http';
import { generateReport, authorizedToken } from '@/lib/server/github';
import { requireUser } from '@/lib/server/firebase';
import { rateLimit } from '@/lib/server/rate-limit';
import { AppError } from '@/lib/errors';

export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const input = generationSchema.parse(await readJson(request));
    await rateLimit(request, 'generate');
    let token = process.env.GITHUB_TOKEN;
    if (input.authorized) {
      const user = await requireUser();
      if (user.username.toLowerCase() !== input.username.toLowerCase())
        throw new AppError(
          'Authorized reports are available only for your connected GitHub account.',
          403,
        );
      token = await authorizedToken(user.id);
    }
    const report = await generateReport(
      input.username,
      input.year,
      token,
      input.authorized,
      input.regenerate,
    );
    return json({ report, receipt: signReport(report) });
  } catch (error) {
    return handleError(error);
  }
}
