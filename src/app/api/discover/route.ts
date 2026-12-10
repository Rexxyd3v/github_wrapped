import { reportsRepository } from '@/lib/server/repository';
import { storageConfigured } from '@/lib/server/database';
import { AppError } from '@/lib/errors';
import { json, handleError } from '@/lib/server/http';
export async function GET(request: Request) {
  try {
    if (!storageConfigured())
      throw new AppError('Public archives are not configured yet.', 503, 'CONFIGURATION');
    const params = new URL(request.url).searchParams;
    const query = (params.get('q') || '').replace(/[^a-z\d-]/gi, '').slice(0, 39);
    const page = Math.min(100, Math.max(0, Math.trunc(Number(params.get('page')) || 0)));
    const year = Number(params.get('year')) || null;
    return json({ reports: await reportsRepository().discover(query, year, page * 12) });
  } catch (error) {
    return handleError(error);
  }
}
