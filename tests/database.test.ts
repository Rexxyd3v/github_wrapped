import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { ReportRepository } from '@/lib/server/repository';
import type { SqlDatabase, SqlConnection, SqlValue } from '@/lib/server/database';
import { reportFixture } from './fixtures/report';

// This adapter executes the repository's data operations against SQLite.
// It does not claim to validate TiDB's TLS, MySQL engine, or row-lock behavior.
let engine: DatabaseSync, repository: ReportRepository;
const alice = 'firebase-alice',
  bob = 'firebase-bob';
const report = { ...reportFixture, id: randomUUID(), source: 'public' as const, username: 'alice' };
let savedId: string;
function compatible(sql: string) {
  const key = sql.includes('INTO users ')
    ? 'firebase_uid'
    : sql.includes('INTO github_credentials ')
      ? 'user_id'
      : 'cache_key';
  return sql
    .replace(/\s+FOR UPDATE/g, '')
    .replace(/INSERT IGNORE INTO/g, 'INSERT OR IGNORE INTO')
    .replace('ON DUPLICATE KEY UPDATE', `ON CONFLICT (${key}) DO UPDATE SET`)
    .replace(/VALUES\((\w+)\)/g, 'excluded.$1');
}
function values(v: SqlValue[] = []) {
  return v.map((value) => (typeof value === 'boolean' ? Number(value) : value));
}
beforeAll(async () => {
  engine = new DatabaseSync(':memory:');
  engine.exec('PRAGMA foreign_keys=ON');
  const source = await readFile(
    new URL('../tidb/migrations/001_initial.sql', import.meta.url),
    'utf8',
  );
  engine.exec(
    source
      .split('-- Table definitions')[1]
      .replace(/^\s*INDEX .+\n/gm, '')
      .replace(/UNIQUE KEY (\w+) /g, 'CONSTRAINT $1 UNIQUE ')
      .replace(/,\s*\)/g, ')')
      .replace(/CHARACTER SET utf8mb4 COLLATE utf8mb4_bin/g, ''),
  );
  const connection: SqlConnection = {
    async query<T>(sql: string, params: SqlValue[] = []) {
      return engine.prepare(compatible(sql)).all(...values(params)) as T[];
    },
    async execute(sql, params) {
      return {
        affectedRows: Number(engine.prepare(compatible(sql)).run(...values(params)).changes),
      };
    },
  };
  const db: SqlDatabase = {
    ...connection,
    async transaction<T>(work: (sql: SqlConnection) => Promise<T>) {
      engine.exec('BEGIN');
      try {
        const result = await work(connection);
        engine.exec('COMMIT');
        return result;
      } catch (error) {
        engine.exec('ROLLBACK');
        throw error;
      }
    },
  };
  repository = new ReportRepository(db);
  await repository.upsertAccount(
    { id: alice, username: 'alice', name: 'Alice', avatarUrl: '' },
    '1001',
    'encrypted-alice-token',
  );
  await repository.upsertAccount(
    { id: bob, username: 'bob', name: 'Bob', avatarUrl: '' },
    '1002',
    'encrypted-bob-token',
  );
});
afterAll(() => engine?.close());
describe.sequential('owner-scoped report repository', () => {
  it('saves a private report for the verified owner', async () => {
    const result = await repository.save(alice, report, false);
    savedId = result.report.id;
    expect(result.report.visibility).toBe('private');
    expect(result.report.share_id).toBeNull();
    expect((await repository.listOwned(alice))[0].payload.username).toBe('alice');
    expect(await repository.listOwned(bob)).toEqual([]);
  });
  it('rejects another owner reading, publishing, or deleting the report', async () => {
    await expect(repository.getOwned(alice.toUpperCase(), savedId)).rejects.toMatchObject({
      status: 404,
    });
    await expect(repository.getOwned(bob, savedId)).rejects.toMatchObject({ status: 404 });
    await expect(repository.setSharing(bob, savedId, 'public', true)).rejects.toMatchObject({
      status: 404,
    });
    await expect(repository.deleteOwned(bob, savedId)).rejects.toMatchObject({ status: 404 });
    expect((await repository.getOwned(alice, savedId)).payload.commits).toBe(report.commits);
  });
  it('does not mix reports for separate owners and prevents accidental replacement', async () => {
    await expect(repository.save(alice, report, false)).rejects.toMatchObject({
      status: 409,
      existingId: savedId,
    });
    const other = await repository.save(bob, { ...report, username: 'bob' }, false);
    expect(other.report.id).not.toBe(savedId);
    expect(other.report.github_username).toBe('bob');
  });
  it('publishes an unlisted link without exposing internal ownership or credentials', async () => {
    const publicReport = await repository.setSharing(alice, savedId, 'public', false);
    expect(publicReport.share_id).toBeTruthy();
    expect((await repository.getPublic(publicReport.share_id!))?.username).toBe('alice');
    expect(await repository.discover('', null, 0)).toEqual([]);
    expect(JSON.stringify(await repository.getPublic(publicReport.share_id!))).not.toContain(
      'encrypted-alice-token',
    );
  });
  it('requires explicit listing and revokes public links immediately', async () => {
    const published = await repository.setSharing(alice, savedId, 'public', true);
    expect(await repository.discover('alice', 2025, 0)).toHaveLength(1);
    expect(await repository.discover('bob', 2025, 0)).toHaveLength(0);
    const privateReport = await repository.setSharing(alice, savedId, 'private', true);
    expect(privateReport.listed).toBe(false);
    expect(await repository.getPublic(published.share_id!)).toBeNull();
  });
  it('explicit replacement preserves the report ID but revokes the old link', async () => {
    const published = await repository.setSharing(alice, savedId, 'public', true);
    const replaced = await repository.save(alice, { ...report, commits: 7 }, true);
    expect(replaced.report.id).toBe(savedId);
    expect(replaced.report.payload.commits).toBe(7);
    expect(replaced.report.visibility).toBe('private');
    expect(await repository.getPublic(published.share_id!)).toBeNull();
  });
  it('isolates provider credentials and removes stored authorization', async () => {
    expect(await repository.getCredential(alice)).toBe('encrypted-alice-token');
    expect(await repository.getCredential(bob)).toBe('encrypted-bob-token');
    await repository.disconnect(bob);
    expect(await repository.getCredential(bob)).toBeNull();
  });
  it('respects the database-backed rate limit', async () => {
    expect(await repository.consumeRateLimit('limit-test', 1, 900)).toBe(true);
    expect(await repository.consumeRateLimit('limit-test', 1, 900)).toBe(false);
  });
  it('makes pending account deletion private and blocks new publishing and saves', async () => {
    const published = await repository.setSharing(alice, savedId, 'public', true);
    await repository.prepareDeletion(alice);
    expect(await repository.getPublic(published.share_id!)).toBeNull();
    expect(await repository.getCredential(alice)).toBeNull();
    await expect(repository.setSharing(alice, savedId, 'public', true)).rejects.toMatchObject({
      status: 403,
    });
    await expect(repository.save(alice, report, true)).rejects.toMatchObject({ status: 403 });
  });
  it('deletes only the chosen account and its data', async () => {
    await repository.deleteAccount(alice);
    expect(await repository.getAccount(alice)).toBeNull();
    expect(await repository.listOwned(alice)).toEqual([]);
    expect(await repository.getAccount(bob)).not.toBeNull();
    expect(await repository.listOwned(bob)).toHaveLength(1);
  });
});
