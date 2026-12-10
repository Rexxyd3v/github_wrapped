import { describe, it, expect } from 'vitest';
import {
  encryptToken,
  decryptToken,
  signReport,
  verifyReport,
  assertOrigin,
} from '@/lib/server/security';
import { reportFixture } from './fixtures/report';
describe('report and token security', () => {
  const report = { ...reportFixture, source: 'public' as const, id: 'a-real-report' };
  it('round-trips encrypted provider tokens without storing plaintext', () => {
    const encrypted = encryptToken('test-only-github-token');
    expect(encrypted).not.toContain('test-only');
    expect(decryptToken(encrypted)).toBe('test-only-github-token');
  });
  it('rejects altered encrypted tokens', () => {
    const bytes = Buffer.from(encryptToken('test-token'), 'base64');
    bytes[30] ^= 1;
    expect(() => decryptToken(bytes.toString('base64'))).toThrow();
  });
  it('only accepts unmodified server-generated receipts', () => {
    const receipt = signReport(report);
    expect(verifyReport(receipt)).toEqual(report);
    const [payload, signature] = receipt.split('.');
    const tampered = JSON.parse(Buffer.from(payload, 'base64url').toString());
    tampered.report.commits = 999999;
    expect(() =>
      verifyReport(`${Buffer.from(JSON.stringify(tampered)).toString('base64url')}.${signature}`),
    ).toThrow();
  });
  it('rejects receipts with legacy sample data', () => {
    const legacyReport = { ...reportFixture, source: 'demo' } as unknown as typeof reportFixture;
    expect(() => verifyReport(signReport(legacyReport))).toThrow('Invalid report data source');
  });
  it('rejects cross-site mutations and missing origins', () => {
    expect(() =>
      assertOrigin(
        new Request('http://localhost:3000/api/generate', {
          headers: { Origin: 'https://attacker.example', 'Content-Type': 'application/json' },
        }),
      ),
    ).toThrow();
    expect(() => assertOrigin(new Request('http://localhost:3000/api/generate'))).toThrow();
    expect(() =>
      assertOrigin(
        new Request('http://localhost:3000/api/generate', {
          headers: { Origin: 'http://localhost:3000', 'Content-Type': 'application/json' },
        }),
      ),
    ).not.toThrow();
  });
});
