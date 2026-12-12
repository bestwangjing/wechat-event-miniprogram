/**
 * 导入演示数据
 * 用法：npm run db:seed
 * 警告：会清空 users / events / enrollments 三张表
 *
 * 支持两种库：
 *  - DB_DRIVER=sqlite：读 sql/seed.sqlite.sql，直接写文件库
 *  - 否则：读 sql/seed.sql，走 MySQL
 */
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// 先加载 .env，否则拿不到 DB_DRIVER，会误走 MySQL
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const USE_SQLITE = (process.env.DB_DRIVER || '').toLowerCase() === 'sqlite';

async function seedSqlite(): Promise<void> {
  const { config } = await import('../config');
  const sqlPath = path.resolve(__dirname, '../../sql/seed.sqlite.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error(`找不到 SQLite 种子脚本：${sqlPath}`);
    process.exit(1);
  }

  // 用 Node 内置 node:sqlite，不需要编译原生模块
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { DatabaseSync } = require('node:sqlite');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { ensureSqliteSchema } = require('../db.sqlite.schema');

  const file = process.env.SQLITE_FILE || './local-dev.db';
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = OFF');

  ensureSqliteSchema({ db });
  db.exec(fs.readFileSync(sqlPath, 'utf8'));
  db.exec('PRAGMA foreign_keys = ON');

  const u = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const e = db.prepare('SELECT COUNT(*) AS c FROM events').get().c;
  const n = db.prepare('SELECT COUNT(*) AS c FROM enrollments').get().c;

  console.log(`SQLite 演示数据导入完成（${file}）：`);
  console.log(`  用户      ${u}`);
  console.log(`  活动      ${e}`);
  console.log(`  报名记录  ${n}`);
  console.log('\n说明：mock 登录时 code 填 seed_me 即为「林小野」');
  console.log('      其他演示用户：seed_101 ~ seed_206');
  console.log(`\n数据库名：${config.db.database}（SQLite 模式下忽略）`);
  db.close();
}

async function seedMysql(): Promise<void> {
  const mysql = await import('mysql2/promise');
  const { config } = await import('../config');

  const sqlPath = path.resolve(__dirname, '../../sql/seed.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error(`找不到种子脚本：${sqlPath}`);
    process.exit(1);
  }
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
  });

  try {
    await conn.query(sql);
    const [u] = await conn.query('SELECT COUNT(*) AS c FROM users');
    const [e] = await conn.query('SELECT COUNT(*) AS c FROM events');
    const [n] = await conn.query('SELECT COUNT(*) AS c FROM enrollments');
    console.log('演示数据导入完成：');
    console.log(`  用户      ${(u as Array<{ c: number }>)[0].c}`);
    console.log(`  活动      ${(e as Array<{ c: number }>)[0].c}`);
    console.log(`  报名记录  ${(n as Array<{ c: number }>)[0].c}`);
    console.log('\n说明：mock 登录时 code 填 seed_me 即为「林小野」');
    console.log('      其他演示用户：seed_101 ~ seed_206');
  } finally {
    await conn.end();
  }
}

async function main(): Promise<void> {
  if (USE_SQLITE) await seedSqlite();
  else await seedMysql();
}

main().catch(e => {
  console.error('导入失败：', e.message);
  process.exit(1);
});
