import { loadEnvConfig } from '@next/env';
import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';

loadEnvConfig(process.cwd());
for (const key of ['TIDB_HOST', 'TIDB_USER', 'TIDB_PASSWORD', 'TIDB_DATABASE']) {
  if (!process.env[key]) throw new Error(`Missing ${key}. Configure .env.local first.`);
}
const connection = await mysql.createConnection({
  host: process.env.TIDB_HOST,
  port: Number(process.env.TIDB_PORT || 4000),
  user: process.env.TIDB_USER,
  password: process.env.TIDB_PASSWORD,
  database: process.env.TIDB_DATABASE,
  ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  multipleStatements: false,
});
try {
  const source = await readFile(
    new URL('../tidb/migrations/001_initial.sql', import.meta.url),
    'utf8',
  );
  // The connection already selected the configured database.
  const tables = source.split('-- Table definitions')[1];
  for (const sql of tables
    .replace(/^--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean))
    await connection.query(sql);
  console.log('TiDB schema is ready.');
} finally {
  await connection.end();
}
