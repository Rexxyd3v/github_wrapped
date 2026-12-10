import 'server-only';
import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from 'mysql2/promise';
import { AppError } from '../errors';

export type SqlValue = string | number | boolean | null;
export interface SqlConnection {
  query<T>(sql: string, values?: SqlValue[]): Promise<T[]>;
  execute(sql: string, values?: SqlValue[]): Promise<{ affectedRows: number }>;
}
export interface SqlDatabase extends SqlConnection {
  transaction<T>(work: (connection: SqlConnection) => Promise<T>): Promise<T>;
}
export const storageConfigured = () =>
  Boolean(
    process.env.TIDB_HOST &&
    process.env.TIDB_USER &&
    process.env.TIDB_PASSWORD &&
    process.env.TIDB_DATABASE,
  );

let pool: Pool | undefined;
function getPool() {
  if (!storageConfigured())
    throw new AppError(
      'TiDB storage is not configured yet. Follow the setup guide in the README.',
      503,
      'CONFIGURATION',
    );
  pool ??= mysql.createPool({
    host: process.env.TIDB_HOST,
    port: Number(process.env.TIDB_PORT || 4000),
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    database: process.env.TIDB_DATABASE,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    connectionLimit: 4,
    maxIdle: 2,
    idleTimeout: 60_000,
    connectTimeout: 10_000,
    enableKeepAlive: true,
    waitForConnections: true,
    queueLimit: 20,
    multipleStatements: false,
    charset: 'utf8mb4',
  });
  return pool;
}
function connection(client: Pool | PoolConnection): SqlConnection {
  return {
    async query<T>(sql: string, values: SqlValue[] = []) {
      const [rows] = await client.execute<RowDataPacket[]>(sql, values);
      return rows as T[];
    },
    async execute(sql: string, values: SqlValue[] = []) {
      const [result] = await client.execute<ResultSetHeader>(sql, values);
      return { affectedRows: result.affectedRows };
    },
  };
}
export function database(): SqlDatabase {
  const pool = getPool();
  return {
    ...connection(pool),
    async transaction<T>(work: (sql: SqlConnection) => Promise<T>) {
      const client = await pool.getConnection();
      try {
        await client.beginTransaction();
        const result = await work(connection(client));
        await client.commit();
        return result;
      } catch (error) {
        await client.rollback();
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
