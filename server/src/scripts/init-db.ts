/**
 * 初始化数据库：建库 + 建表
 * 用法：npm run db:init
 * 会先连接不带 database 的实例，执行 schema.sql
 */
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { config } from '../config';

async function main(): Promise<void> {
  const sqlPath = path.resolve(__dirname, '../../sql/schema.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error(`找不到建表脚本：${sqlPath}`);
    process.exit(1);
  }
  const sql = fs.readFileSync(sqlPath, 'utf8');

  console.log(`连接 MySQL ${config.db.host}:${config.db.port} ...`);
  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    await conn.query(sql);
    console.log(`数据库 ${config.db.database} 与数据表已就绪`);

    const [tables] = await conn.query(
      `SELECT TABLE_NAME, TABLE_COMMENT FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME`,
      [config.db.database]
    );
    console.log('已创建的表：');
    (tables as Array<{ TABLE_NAME: string; TABLE_COMMENT: string }>).forEach(t => {
      console.log(`  - ${t.TABLE_NAME}  ${t.TABLE_COMMENT}`);
    });
    console.log('\n下一步：npm run db:seed 导入演示数据');
  } finally {
    await conn.end();
  }
}

main().catch(e => {
  console.error('初始化失败：', e.message);
  process.exit(1);
});
