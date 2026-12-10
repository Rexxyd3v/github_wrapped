import 'server-only';
import { createHash } from 'node:crypto';
import { storageConfigured } from './database';
import { reportsRepository } from './repository';
import { AppError } from '../errors';

const buckets = new Map<string, { count: number; until: number }>();
export async function rateLimit(
  request: Request,
  namespace: string,
  limit = 5,
  windowSeconds = 900,
) {
  const trusted = process.env.VERCEL === '1' || process.env.TRUST_PROXY === 'true';
  const ip = trusted
    ? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    : 'local';
  const key = createHash('sha256')
    .update(`${process.env.RATE_LIMIT_SALT || 'development'}:${namespace}:${ip}`)
    .digest('hex');
  if (storageConfigured()) {
    const allowed = await reportsRepository().consumeRateLimit(key, limit, windowSeconds);
    if (!allowed)
      throw new AppError(
        'You’ve generated several reports. Please try again in a few minutes.',
        429,
        'RATE_LIMIT',
      );
    return;
  }
  if (process.env.NODE_ENV === 'production')
    throw new AppError(
      'The production database must be configured before generating reports.',
      503,
      'CONFIGURATION',
    );
  const now = Date.now();
  for (const [k, b] of buckets) if (b.until < now) buckets.delete(k);
  const b = buckets.get(key) || { count: 0, until: now + windowSeconds * 1000 };
  if (b.count >= limit)
    throw new AppError(
      'You’ve generated several reports. Please try again in a few minutes.',
      429,
      'RATE_LIMIT',
      new Date(b.until).toISOString(),
    );
  b.count++;
  buckets.set(key, b);
}
