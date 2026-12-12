/**
 * 开发用 SQLite 兼容层（零依赖）
 * ------------------------------------------------------------
 * 目的：本机没有 MySQL 时，也能完整跑通接口逻辑做自测。
 * 生产环境永远走 MySQL，这个文件只在 DB_DRIVER=sqlite 时生效。
 *
 * 底层用 Node.js 内置的 node:sqlite（Node 22+），不需要编译原生模块，
 * 换机器、换 Node 版本都不用重新 build。
 *
 * 方言翻译：
 *   NOW()          -> datetime('now','localtime')
 *   GREATEST(a,b)  -> MAX(a,b)
 *   FOR UPDATE     -> 去掉（SQLite 本身写锁）
 */
import type { ResultSetHeader } from 'mysql2/promise';

type AnyRow = Record<string, unknown>;

function translate(sql: string): string {
  let s = sql;
  s = s.replace(/\bNOW\(\)/gi, "datetime('now','localtime')");
  s = s.replace(/\bGREATEST\s*\(/gi, 'MAX(');
  s = s.replace(/\bFOR\s+UPDATE\b/gi, ' ');
  return s;
}

/**
 * 参数归一化：node:sqlite 只接受 number / string / bigint / buffer / null
 * - Date -> 'YYYY-MM-DD HH:mm:ss'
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

/** 这条 SQL 是否会产生结果集 */
function isSelect(sql: string): boolean {
  return /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql);
}

function makeResult(changes: number, lastInsertRowid: number | bigint): ResultSetHeader {
  return {
    affectedRows: changes,
    changedRows: changes,
    insertId: Number(lastInsertRowid),
    warningStatus: 0,
    fieldCount: 0,
    info: '',
    serverStatus: 0,
  } as ResultSetHeader;
}

class SqliteConnection {
  constructor(public db: any) {}

  async query(sql: string, params: unknown[] = []): Promise<[AnyRow[], unknown]> {
    const text = translate(sql);
    const p = normalizeParams(params);
    const stmt = this.db.prepare(text);

    if (isSelect(text)) {
      return [stmt.all(...p) as AnyRow[], []];
    }
    const info = stmt.run(...p);
    return [makeResult(info.changes, info.lastInsertRowid) as unknown as AnyRow[], []];
  }

  async execute(sql: string, params: unknown[] = []): Promise<[ResultSetHeader, unknown]> {
    const text = translate(sql);
    const p = normalizeParams(params);
    const stmt = this.db.prepare(text);
    const info = stmt.run(...p);
    return [makeResult(info.changes, info.lastInsertRowid), []];
  }

  async beginTransaction(): Promise<void> {
    this.db.exec('BEGIN');
  }
  async commit(): Promise<void> {
    this.db.exec('COMMIT');
  }
  async rollback(): Promise<void> {
    try {
      this.db.exec('ROLLBACK');
    } catch {
      // 不在事务里，忽略
    }
  }
  release(): void {}
  async ping(): Promise<void> {}
  async end(): Promise<void> {}
}

export class SqlitePool {
  db: any;
  private conn: SqliteConnection;

  constructor(file: string) {
    // Node 22+ 内置，无需编译原生模块
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { DatabaseSync } = require('node:sqlite');
    this.db = new DatabaseSync(file === ':memory:' ? ':memory:' : file);
    try {
      this.db.exec('PRAGMA journal_mode = WAL');
    } catch {
      /* ignore */
    }
    try {
      this.db.exec('PRAGMA foreign_keys = ON');
    } catch {
      /* ignore */
    }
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
