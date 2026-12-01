import mysql from 'mysql2/promise';
import { env } from './env';

declare global {
  // eslint-disable-next-line no-var
  var __encuestaPool: mysql.Pool | undefined;
}

export const pool: mysql.Pool =
  globalThis.__encuestaPool ??
  (globalThis.__encuestaPool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    dateStrings: true,
  }));

export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function one<T = any>(sql: string, params: any[] = []): Promise<T | undefined> {
  return (await query<T>(sql, params))[0];
}
