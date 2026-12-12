/**
 * 开发用 SQLite 兼容层
 * ------------------------------------------------------------
 * 目的：本机没有 MySQL 时，也能完整跑通接口逻辑做自测。
 * 生产环境永远走 MySQL，这个文件只在 DB_DRIVER=sqlite 时生效。
 *
 * 实现方式：把 MySQL 方言在最小范围内翻译成 SQLite 方言
 *   - NOW()          -> CURRENT_TIMESTAMP
 *   - GREATEST(a,b)  -> MAX(a,b)
 *   - FOR UPDATE     -> 去掉（SQLite 本身写锁）
 *   - LIKE           -> 保留
 * 同时模拟连接池接口（query / execute / getConnection / transaction）。
 */
import type { RowDataPacket, ResultSetHeader, PoolConnection } from 'mysql2/promise';

type AnyRow = Record<string, unknown>;

function translate(sql: string): string {
  let s = sql;
  s = s.replace(/\bNOW\(\)/gi, "datetime('now','localtime')");
  s = s.replace(/\bGREATEST\s*\(/gi, 'MAX(');
  s = s.replace(/\bFOR\s+UPDATE\b/gi, '');
  s = s.replace(/\bLIMIT\s+\?\s+OFFSET\s+\?/gi, 'LIMIT ? OFFSET ?');
  return s;
}

/**
 * 参数归一化：SQLite 只接受 number / string / bigint / buffer / null
 * - Date -> 'YYYY-MM-DD HH:mm:ss'（与 MySQL DATETIME 一致，便于字符串比较）
 * - boolean -> 0/1
 * - undefined -> null
 */
function normalizeParams(params: unknown[]): unknown[] {
  return params.map(p => {
    if (p === undefined) return null;
    if (p instanceof Date) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${p.getFullYear()}-${pad(p.getMonth() + 1)}-${pad(p.getDate())} ` +
        `${pad(p.getHours())}:${pad(p.getMinutes())}:${pad(p.getSeconds())}`;
    }
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p;
  });
}

/** 计算 INSERT 的 affectedRows / insertId */
function makeResult(info: { changes: number; lastInsertRowid: number | bigint }): ResultSetHeader {
  return {
    affectedRows: info.changes,
    changedRows: info.changes,
    insertId: Number(info.lastInsertRowid),
    warningStatus: 0,
    fieldCount: 0,
    info: '',
    serverStatus: 0,
  } as ResultSetHeader;
}

class SqliteConnection {
  constructor(private db: any) {}

  async query(sql: string, params: unknown[] = []): Promise<[AnyRow[], unknown]> {
    const stmt = this.db.prepare(translate(sql));
    const p = normalizeParams(params) as never[];
    if (stmt.reader) {
      return [stmt.all(p) as AnyRow[], []];
    }
    return [makeResult(stmt.run(p)) as unknown as AnyRow[], []];
  }

  async execute(sql: string, params: unknown[] = []): Promise<[ResultSetHeader, unknown]> {
    const stmt = this.db.prepare(translate(sql));
    const info = stmt.run(normalizeParams(params) as never[]);
    return [makeResult(info), []];
  }

  async beginTransaction(): Promise<void> {
    this.db.exec('BEGIN');
  }
  async commit(): Promise<void> {
    this.db.exec('COMMIT');
  }
  async rollback(): Promise<void> {
    this.db.exec('ROLLBACK');
  }
  release(): void {}
  async ping(): Promise<void> {}
  async end(): Promise<void> {}
}

export class SqlitePool {
  db: any;
  private conn: SqliteConnection;

  constructor(file: string) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Database = require('better-sqlite3');
    this.db = new Database(file === ':memory:' ? ':memory:' : file);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.conn = new SqliteConnection(this.db);
  }

  async query<T>(sql: string, params: unknown[] = []): Promise<[T[], unknown]> {
    return this.conn.query(sql, params) as Promise<[T[], unknown]>;
  }

  async execute(sql: string, params: unknown[] = []): Promise<[ResultSetHeader, unknown]> {
    return this.conn.execute(sql, params);
  }

  async getConnection(): Promise<SqliteConnection> {
    return this.conn;
  }

  async end(): Promise<void> {
    this.db.close();
  }
}

export function isSqlite(): boolean {
  return (process.env.DB_DRIVER || '').toLowerCase() === 'sqlite';
}

export type { PoolConnection };
