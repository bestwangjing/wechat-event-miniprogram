/**
 * 导入演示数据
 * 用法：npm run db:seed
 * 警告：会清空 users / events / enrollments 三张表
 */
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { config } from '../config';

async function main(): Promise<void> {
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
    console.log('\n说明：「林小野」对应 openid = seed_me');
    console.log('本地 mock 登录时，用 code = seed_me 即可登录成该用户。');
  } finally {
    await conn.end();
  }
}

main().catch(e => {
  console.error('导入失败：', e.message);
  process.exit(1);
});
