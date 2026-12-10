import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from '../errors';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function handleError(error: unknown) {
  if (error instanceof ZodError)
    return json({ error: error.issues[0]?.message || 'Invalid input.', code: 'VALIDATION' }, 400);
  if (error instanceof AppError)
    return json({ error: error.message, code: error.code, retryAt: error.retryAt }, error.status);
  if (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name))
    return json(
      { error: 'GitHub took too long to respond. Please try again.', code: 'UPSTREAM_TIMEOUT' },
      504,
    );
  console.error('Request failed:', error instanceof Error ? error.message : 'Unknown error');
  return json({ error: 'Something went wrong. Please try again.', code: 'INTERNAL' }, 500);
}
