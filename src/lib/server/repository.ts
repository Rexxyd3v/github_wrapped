import 'server-only';
import { randomUUID } from 'node:crypto';
import { AppError } from '../errors';
import type { SavedReport, SessionUser, WrappedReport } from '../types';
import { database, type SqlConnection, type SqlDatabase } from './database';

export interface Account extends SessionUser {
  githubId: string;
  deletionPending: boolean;
}
interface AccountRow {
  firebase_uid: string;
  github_id: string;
  github_username: string;
  display_name: string;
  avatar_url: string;
  deletion_pending: number;
}
interface ReportRow {
  id: string;
  github_username: string;
  year: number;
  visibility: 'private' | 'public';
  listed: number;
  share_id: string | null;
  created_at: number;
  updated_at: number;
  payload: WrappedReport | string;
}
function payload(value: WrappedReport | string) {
  return typeof value === 'string' ? (JSON.parse(value) as WrappedReport) : value;
}
function saved(row: ReportRow): SavedReport {
  return {
    ...row,
    listed: Boolean(row.listed),
    created_at: new Date(Number(row.created_at)).toISOString(),
    updated_at: new Date(Number(row.updated_at)).toISOString(),
    payload: payload(row.payload),
  };
}
function account(row: AccountRow): Account {
  return {
    id: row.firebase_uid,
    githubId: row.github_id,
    username: row.github_username,
    name: row.display_name,
    avatarUrl: row.avatar_url,
    deletionPending: Boolean(row.deletion_pending),
  };
}
const reportColumns =
  'id,github_username,year,visibility,listed,share_id,created_at,updated_at,payload';

export class DuplicateReportError extends AppError {
  constructor(public existingId?: string) {
    super(
      'You already saved this developer and year. Open it, or explicitly replace it.',
      409,
      'DUPLICATE',
    );
  }
}

// All private operations require the UID obtained from a verified Firebase session.
// This boundary replaces PostgreSQL RLS: every private query includes its owner.
export class ReportRepository {
  constructor(private readonly db: SqlDatabase) {}
  async getAccount(uid: string) {
    const [row] = await this.db.query<AccountRow>('SELECT * FROM users WHERE firebase_uid = ?', [
      uid,
    ]);
    return row ? account(row) : null;
  }
  async upsertAccount(user: SessionUser, githubId: string, encryptedToken: string) {
    const now = Date.now();
    await this.db.transaction(async (sql) => {
      await sql.execute(
        `INSERT INTO users (firebase_uid,github_id,github_username,display_name,avatar_url,deletion_pending,created_at,updated_at)
        VALUES (?,?,?,?,?,0,?,?) ON DUPLICATE KEY UPDATE github_username=VALUES(github_username),display_name=VALUES(display_name),avatar_url=VALUES(avatar_url),updated_at=VALUES(updated_at)`,
        [user.id, githubId, user.username, user.name, user.avatarUrl, now, now],
      );
      const [stored] = await sql.query<AccountRow>(
        'SELECT * FROM users WHERE firebase_uid = ? FOR UPDATE',
        [user.id],
      );
      if (!stored || stored.github_id !== githubId)
        throw new AppError('This GitHub identity could not be connected.', 409);
      if (stored.deletion_pending) return;
      await sql.execute(
        `INSERT INTO github_credentials (user_id,encrypted_token,updated_at) VALUES (?,?,?)
        ON DUPLICATE KEY UPDATE encrypted_token=VALUES(encrypted_token),updated_at=VALUES(updated_at)`,
        [user.id, encryptedToken, now],
      );
    });
    return (await this.getAccount(user.id))!;
  }
  private async activeOwner(sql: SqlConnection, uid: string) {
    const [row] = await sql.query<{ firebase_uid: string }>(
      'SELECT firebase_uid FROM users WHERE firebase_uid = ? AND deletion_pending = 0 FOR UPDATE',
      [uid],
    );
    if (!row)
      throw new AppError(
        'Your account is unavailable or pending deletion.',
        403,
        'ACCOUNT_UNAVAILABLE',
      );
  }
  async listOwned(uid: string) {
    return (
      await this.db.query<ReportRow>(
        `SELECT ${reportColumns} FROM reports WHERE user_id = ? ORDER BY year DESC,updated_at DESC`,
        [uid],
      )
    ).map(saved);
  }
  async getOwned(uid: string, id: string) {
    const [row] = await this.db.query<ReportRow>(
      `SELECT ${reportColumns} FROM reports WHERE id = ? AND user_id = ?`,
      [id, uid],
    );
    if (!row) throw new AppError('This report isn’t available.', 404, 'NOT_FOUND');
    return saved(row);
  }
  async save(uid: string, report: WrappedReport, replace: boolean) {
    return this.db.transaction(async (sql) => {
      // Serializing writes on the owner also prevents save/delete-account races.
      await this.activeOwner(sql, uid);
      const username = report.username.toLowerCase();
      const [existing] = await sql.query<{ id: string }>(
        'SELECT id FROM reports WHERE user_id = ? AND github_username = ? AND year = ? FOR UPDATE',
        [uid, username, report.year],
      );
      if (existing && !replace) throw new DuplicateReportError(existing.id);
      const id = existing?.id || randomUUID(),
        now = Date.now();
      if (existing)
        await sql.execute(
          `UPDATE reports SET payload=?,visibility='private',listed=0,share_id=NULL,updated_at=? WHERE id=? AND user_id=?`,
          [JSON.stringify(report), now, id, uid],
        );
      else
        await sql.execute(
          `INSERT INTO reports (id,user_id,github_username,year,payload,visibility,listed,share_id,created_at,updated_at) VALUES (?,?,?,?,?,'private',0,NULL,?,?)`,
          [id, uid, username, report.year, JSON.stringify(report), now, now],
        );
      const [row] = await sql.query<ReportRow>(
        `SELECT ${reportColumns} FROM reports WHERE id = ? AND user_id = ?`,
        [id, uid],
      );
      return { report: saved(row), replaced: Boolean(existing) };
    });
  }
  async setSharing(uid: string, id: string, visibility: 'private' | 'public', listed: boolean) {
    return this.db.transaction(async (sql) => {
      await this.activeOwner(sql, uid);
      const [row] = await sql.query<ReportRow>(
        `SELECT ${reportColumns} FROM reports WHERE id = ? AND user_id = ? FOR UPDATE`,
        [id, uid],
      );
      if (!row) throw new AppError('This report isn’t available.', 404, 'NOT_FOUND');
      const shareId = visibility === 'public' ? row.share_id || randomUUID() : null;
      const isListed = visibility === 'public' && listed;
      const now = Date.now();
      await sql.execute(
        'UPDATE reports SET visibility=?,listed=?,share_id=?,updated_at=? WHERE id=? AND user_id=?',
        [visibility, isListed, shareId, now, id, uid],
      );
      return saved({
        ...row,
        visibility,
        listed: Number(isListed),
        share_id: shareId,
        updated_at: now,
      });
    });
  }
  async deleteOwned(uid: string, id: string) {
    const result = await this.db.execute('DELETE FROM reports WHERE id = ? AND user_id = ?', [
      id,
      uid,
    ]);
    if (!result.affectedRows) throw new AppError('This report isn’t available.', 404, 'NOT_FOUND');
  }
  async getPublic(shareId: string) {
    const [row] = await this.db.query<{ payload: WrappedReport | string }>(
      `SELECT r.payload FROM reports r JOIN users u ON u.firebase_uid=r.user_id WHERE r.share_id=? AND r.visibility='public' AND u.deletion_pending=0`,
      [shareId],
    );
    return row ? payload(row.payload) : null;
  }
  async discover(search: string, year: number | null, offset: number) {
    const rows = await this.db.query<{
      share_id: string;
      github_username: string;
      year: number;
      updated_at: number;
      payload: string | WrappedReport;
    }>(
      `SELECT r.share_id,r.github_username,r.year,r.updated_at,r.payload FROM reports r JOIN users u ON u.firebase_uid=r.user_id WHERE r.visibility='public' AND r.listed=1 AND u.deletion_pending=0 AND r.github_username LIKE ? AND (? IS NULL OR r.year=?) ORDER BY r.updated_at DESC,r.id LIMIT 12 OFFSET ?`,
      [`%${search}%`, year, year, offset],
    );
    return rows.map(({ payload: data, updated_at, ...row }) => {
      const report = payload(data);
      return {
        ...row,
        source: report.source,
        updated_at: new Date(Number(updated_at)).toISOString(),
        preview: {
          avatarUrl: report.avatarUrl,
          commits: report.commits,
          activeDays: report.activeDays,
          topLanguage: report.languages[0]?.name ?? null,
        },
      };
    });
  }
  async getCredential(uid: string) {
    const [row] = await this.db.query<{ encrypted_token: string }>(
      'SELECT c.encrypted_token FROM github_credentials c JOIN users u ON u.firebase_uid=c.user_id WHERE c.user_id=? AND u.deletion_pending=0',
      [uid],
    );
    return row?.encrypted_token || null;
  }
  async disconnect(uid: string) {
    await this.db.execute('DELETE FROM github_credentials WHERE user_id=?', [uid]);
  }
  async prepareDeletion(uid: string) {
    await this.db.transaction(async (sql) => {
      await sql.query('SELECT firebase_uid FROM users WHERE firebase_uid=? FOR UPDATE', [uid]);
      await sql.execute('UPDATE users SET deletion_pending=1,updated_at=? WHERE firebase_uid=?', [
        Date.now(),
        uid,
      ]);
      await sql.execute(
        `UPDATE reports SET visibility='private',listed=0,share_id=NULL,updated_at=? WHERE user_id=?`,
        [Date.now(), uid],
      );
      await sql.execute('DELETE FROM github_credentials WHERE user_id=?', [uid]);
    });
  }
  async deleteAccount(uid: string) {
    await this.db.transaction(async (sql) => {
      await sql.execute('DELETE FROM reports WHERE user_id=?', [uid]);
      await sql.execute('DELETE FROM github_credentials WHERE user_id=?', [uid]);
      await sql.execute('DELETE FROM users WHERE firebase_uid=?', [uid]);
    });
  }
  async cached(key: string) {
    const [row] = await this.db.query<{ payload: WrappedReport | string }>(
      'SELECT payload FROM report_cache WHERE cache_key=? AND expires_at>?',
      [key, Date.now()],
    );
    return row ? payload(row.payload) : null;
  }
  async cache(key: string, report: WrappedReport) {
    await this.db.execute(
      'INSERT INTO report_cache (cache_key,payload,expires_at) VALUES (?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),expires_at=VALUES(expires_at)',
      [key, JSON.stringify(report), Date.now() + 3600_000],
    );
  }
  async consumeRateLimit(key: string, limit: number, seconds: number) {
    return this.db.transaction(async (sql) => {
      const now = Date.now();
      await sql.execute(
        'INSERT IGNORE INTO rate_limits (bucket_key,requests,expires_at) VALUES (?,0,?)',
        [key, now + seconds * 1000],
      );
      const [row] = await sql.query<{ requests: number; expires_at: number }>(
        'SELECT requests,expires_at FROM rate_limits WHERE bucket_key=? FOR UPDATE',
        [key],
      );
      const expired = Number(row.expires_at) <= now;
      if (!expired && row.requests >= limit) return false;
      await sql.execute('UPDATE rate_limits SET requests=?,expires_at=? WHERE bucket_key=?', [
        expired ? 1 : row.requests + 1,
        expired ? now + seconds * 1000 : Number(row.expires_at),
        key,
      ]);
      return true;
    });
  }
}
export const reportsRepository = () => new ReportRepository(database());
