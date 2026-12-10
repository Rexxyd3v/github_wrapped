import 'server-only';
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import type { WrappedReport } from '../types';
import { AppError } from '../errors';

const developmentSecret = randomBytes(32);
function encryptionKey() {
  const value = process.env.TOKEN_ENCRYPTION_KEY;
  if (!value && process.env.NODE_ENV !== 'production') return developmentSecret;
  const key = Buffer.from(value || '', 'base64');
  if (key.length !== 32)
    throw new AppError(
      'Server encryption is not configured. Set TOKEN_ENCRYPTION_KEY.',
      503,
      'CONFIGURATION',
    );
  return key;
}
export function encryptToken(token: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}
export function decryptToken(value: string) {
  const b = Buffer.from(value, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', encryptionKey(), b.subarray(0, 12));
  cipher.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([cipher.update(b.subarray(28)), cipher.final()]).toString('utf8');
}
export function signReport(report: WrappedReport) {
  const payload = Buffer.from(
    JSON.stringify({ report, expires: Date.now() + 24 * 60 * 60 * 1000 }),
  ).toString('base64url');
  return `${payload}.${createHmac('sha256', encryptionKey()).update(payload).digest('base64url')}`;
}
export function verifyReport(receipt: string): WrappedReport {
  const [payload, signature, extra] = receipt.split('.');
  if (!payload || !signature || extra)
    throw new AppError('Invalid report receipt. Generate the report again.');
  const expected = createHmac('sha256', encryptionKey()).update(payload).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new AppError('This report could not be verified. Generate it again.');
  let data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new AppError('Invalid report receipt.');
  }
  if (typeof data.expires !== 'number' || data.expires < Date.now())
    throw new AppError('This report has expired. Generate it again.', 410, 'EXPIRED');
  if (data.report?.source !== 'public' && data.report?.source !== 'oauth')
    throw new AppError('Invalid report data source. Generate the report again.');
  return data.report;
}
export function appOrigin() {
  return new URL(process.env.APP_URL || 'http://localhost:3000').origin;
}
export function assertOrigin(request: Request) {
  if (request.headers.get('origin') !== appOrigin())
    throw new AppError('This request must come from the application.', 403, 'ORIGIN');
  const type = request.headers.get('content-type') || '';
  if (!type.startsWith('application/json')) throw new AppError('Expected a JSON request.', 415);
}
export async function readJson(request: Request) {
  if (Number(request.headers.get('content-length')) > 300_000)
    throw new AppError('Request is too large.', 413);
  const body = await request.text();
  if (Buffer.byteLength(body) > 300_000) throw new AppError('Request is too large.', 413);
  try {
    return JSON.parse(body);
  } catch {
    throw new AppError('Invalid JSON request.');
  }
}
