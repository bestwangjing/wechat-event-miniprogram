import mysql, { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { config } from './config';

/**
 * 数据访问层
 * - 默认走 MySQL（生产 / 正式开发）
 * - DB_DRIVER=sqlite 时走 SQLite 兼容层，仅用于本机无 MySQL 时的自测
 */
const USE_SQLITE = (process.env.DB_DRIVER || '').toLowerCase() === 'sqlite';

/* eslint-disable @typescript-eslint/no-explicit-any */
let driver: any;

if (USE_SQLITE) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { SqlitePool } = require('./db.sqlite');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { ensureSqliteSchema } = require('./db.sqlite.schema');
  console.warn('[数据库] 使用 SQLite 兼容层（仅限本地自测，不要用于生产）');
  driver = new SqlitePool(process.env.SQLITE_FILE || ':memory:');
  // 零配置起服务：表不存在就建
  ensureSqliteSchema(driver);
  console.log('[数据库] SQLite 表结构已就绪');
} else {
  driver = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    waitForConnections: true,
    connectionLimit: config.db.connectionLimit,
    queueLimit: 0,
    charset: 'utf8mb4_unicode_ci',
    timezone: '+08:00',
    dateStrings: false,
    supportBigNumbers: true,
  });
}

export const pool: Pool = driver as Pool;

/** 执行查询，返回行数组 */
export async function query<T extends RowDataPacket>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const [rows] = await driver.query(sql, params);
  return rows as T[];
}

/** 执行查询，返回第一行或 null */
export async function queryOne<T extends RowDataPacket>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length ? rows[0] : null;
}

/** 执行写操作，返回 insertId / affectedRows */
export async function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await driver.execute(sql, params);
  return result as ResultSetHeader;
}

/** 事务包装：自动 begin / commit / rollback */
export async function transaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = (await driver.getConnection()) as PoolConnection;
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function pingDatabase(): Promise<void> {
  const conn = (await driver.getConnection()) as PoolConnection;
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

export async function closePool(): Promise<void> {
  await driver.end();
}
