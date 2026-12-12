/**
 * 自测脚本：不需要真实 MySQL，用 SQLite 内存库跑通全部接口。
 * 用法：npm run test
 *
 * 覆盖：登录、发布、列表筛选、详情、报名、重复报名、取消报名、
 *      名额已满、名单权限、我的报名、我的发布、统计、并发抢名额、边界异常。
 */
// 环境变量必须在加载 db 之前设置
process.env.DB_DRIVER = 'sqlite';
process.env.SQLITE_FILE = ':memory:';
process.env.WX_MOCK_LOGIN = 'true';

import express from 'express';

let server: import('http').Server;
let base = '';
let pool: any;
let app: express.Express;

/** 拿到 SQLite 底层句柄（仅自测用，直接操作表数据） */
function getDb(): any {
  return pool.db;
}

/* ------------------------------------------------------------
   建表（SQLite 方言，从 MySQL schema 手工改写）
   ------------------------------------------------------------ */
function createTables() {
  const db = getDb();
  db.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY,
      openid TEXT NOT NULL UNIQUE,
      unionid TEXT,
      nickname TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE events (
      id TEXT PRIMARY KEY,
      host_id TEXT NOT NULL,
      title TEXT NOT NULL,
      cover TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      location_name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      latitude REAL,
      longitude REAL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 0,
      joined_count INTEGER NOT NULL DEFAULT 0,
      fee INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'joined',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(event_id, user_id)
    );
    CREATE INDEX idx_ev_status_start ON events(status, start_time);
    CREATE INDEX idx_en_event_status ON enrollments(event_id, status);
  `);
}

/* ------------------------------------------------------------
   测试驱动
   ------------------------------------------------------------ */
/** 必须先设好环境变量再加载 db 与路由（动态 import 保证顺序） */
async function bootstrap(): Promise<void> {
  const dbMod = await import('../db');
  const { authRouter } = await import('../routes/auth.routes');
  const { eventRouter } = await import('../routes/event.routes');
  const { errorHandler, notFoundHandler } = await import('../middleware/common');

  pool = dbMod.pool;
  app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);
}

function listen(): Promise<void> {
  return new Promise(resolve => {
    server = app.listen(0, () => {
      const addr = server.address() as import('net').AddressInfo;
      base = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
}

interface Res<T = any> {
  status: number;
  code: number;
  message: string;
  data: T;
}

async function call<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string } = {}
): Promise<Res<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  const res = await fetch(base + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const json = (await res.json()) as Omit<Res<T>, 'status'>;
  return { ...json, status: res.status };
}

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, extra?: unknown) {
  if (condition) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  ✗ ${name}${extra !== undefined ? '  → ' + JSON.stringify(extra) : ''}`);
  }
}

async function main() {
  await bootstrap();
  createTables();
  await listen();

  console.log(`\n趣聚后端自测（SQLite 内存库）  ${base}\n`);

  // ========== 1. 登录 ==========
  console.log('[1] 登录与鉴权');
  const l1 = await call('/api/auth/login', { method: 'POST', body: { code: 'alice', nickname: 'Alice' } });
  check('首次登录自动注册', l1.code === 0 && !!l1.data.token, l1);
  check('返回 mock 标记', l1.data.mock === true);
  const alice = l1.data.token;
  const aliceId = l1.data.user.id;

  const l1again = await call('/api/auth/login', { method: 'POST', body: { code: 'alice' } });
  check('二次登录同一用户', l1again.data.user.id === aliceId);

  const l2 = await call('/api/auth/login', { method: 'POST', body: { code: 'bob', nickname: 'Bob' } });
  const bob = l2.data.token;
  const bobId = l2.data.user.id;

  const l3 = await call('/api/auth/login', { method: 'POST', body: { code: 'carol', nickname: 'Carol' } });
  const carol = l3.data.token;

  const l4 = await call('/api/auth/login', { method: 'POST', body: { code: 'dave', nickname: 'Dave' } });
  const dave = l4.data.token;

  const noAuth = await call('/api/events/me/stats');
  check('无 token 访问受保护接口返回 401', noAuth.status === 401, noAuth);

  const badToken = await call('/api/events/me/stats', { token: 'garbage.token.here' });
  check('无效 token 返回 401', badToken.status === 401);

  await call('/api/auth/login', { method: 'POST', body: { code: 'alice' } });
  const meRes = await call('/api/auth/me', { token: alice });
  check('GET /auth/me 返回本人', meRes.data.id === aliceId);

  // ========== 2. 发布活动 ==========
  console.log('\n[2] 发布活动');
  const future = new Date(Date.now() + 2 * 86400000).toISOString();
  const futureEnd = new Date(Date.now() + 2 * 86400000 + 3 * 3600000).toISOString();

  const badCreate = await call('/api/events', {
    method: 'POST', token: alice,
    body: { title: 'x', cover: 'nope', category: 'xx', locationName: '', capacity: 0, description: '' },
  });
  check('缺字段/格式错误被拦截', badCreate.code !== 0 && badCreate.status === 400, badCreate);

  const pastCreate = await call('/api/events', {
    method: 'POST', token: alice,
    body: {
      title: '过去的活动', cover: 'https://a.com/1.jpg', category: 'sports',
      locationName: '深圳', capacity: 5, description: '测试', startTime: new Date(Date.now() - 86400000).toISOString(),
    },
  });
  check('开始时间早于现在被拒绝', pastCreate.code !== 0, pastCreate);

  const c1 = await call('/api/events', {
    method: 'POST', token: alice,
    body: {
      title: '周末爬山活动', cover: 'https://a.com/1.jpg', category: 'outdoor',
      locationName: '深圳 · 梧桐山', address: '北门停车场',
      capacity: 3, fee: 0, description: '一起爬山看日出', startTime: future, endTime: futureEnd,
    },
  });
  check('发布成功返回 201', c1.status === 201 && !!c1.data.id, c1);
  const evId = c1.data.id;
  check('初始报名数为 0', c1.data.joinedCount === 0);
  check('状态为 open', c1.data.status === 'open');

  const c2 = await call('/api/events', {
    method: 'POST', token: alice,
    body: {
      title: '读书会', cover: 'https://a.com/2.jpg', category: 'study',
      locationName: '广州 · 天河', capacity: 10, description: '共读一本书',
      startTime: new Date(Date.now() + 3 * 86400000).toISOString(),
    },
  });
  check('不传结束时间自动补 3 小时', c2.code === 0 &&
    new Date(c2.data.endTime).getTime() - new Date(c2.data.startTime).getTime() === 3 * 3600000, c2.data);

  const c3 = await call('/api/events', {
    method: 'POST', token: bob,
    body: {
      title: '已经结束的活动', cover: 'https://a.com/3.jpg', category: 'game',
      locationName: '深圳', capacity: 5, description: '历史活动',
      // 允许创建近过去的活动用于测试状态展示（这里用现在+1分钟后开始，稍后手工改表）
      startTime: new Date(Date.now() + 60000).toISOString(),
    },
  });
  const endedEvId = c3.data.id;

  // ========== 3. 列表与筛选 ==========
  console.log('\n[3] 列表与筛选');
  const listAll = await call('/api/events');
  check('列表返回 3 条', listAll.data.total === 3, listAll.data.total);
  check('列表按开始时间升序', listAll.data.items[0].startTime <= listAll.data.items[1].startTime);

  const listCat = await call('/api/events?category=outdoor');
  check('按分类筛选', listCat.data.total === 1 && listCat.data.items[0].id === evId);

  const listKw = await call('/api/events?keyword=爬山');
  check('按关键词搜索标题', listKw.data.total === 1, listKw.data.total);

  const listKw2 = await call('/api/events?keyword=天河');
  check('按关键词搜索地点', listKw2.data.total === 1, listKw2.data.total);

  const listUp = await call('/api/events?status=upcoming');
  check('只看未结束', listUp.data.items.every((e: any) => e.status !== 'end'));

  const listPage = await call('/api/events?page=1&pageSize=2');
  check('分页 pageSize 生效', listPage.data.items.length === 2 && listPage.data.total === 3);

  const cats = await call('/api/events/categories');
  check('分类字典 7 项', cats.data.length === 7);

  // ========== 4. 详情 ==========
  console.log('\n[4] 详情');
  const d1 = await call(`/api/events/${evId}`);
  check('游客可看详情', d1.code === 0 && d1.data.id === evId);
  check('游客 myStatus = none', d1.data.myStatus === 'none');
  check('详情含 host 信息', d1.data.host.nickname === 'Alice', d1.data.host);

  const d2 = await call(`/api/events/${evId}`, { token: alice });
  check('发起人 isHost = true', d2.data.isHost === true);

  const d404 = await call('/api/events/not_exist');
  check('不存在的活动返回 404', d404.status === 404);

  // ========== 5. 报名 ==========
  console.log('\n[5] 报名 / 取消报名 / 名额');
  const j1 = await call(`/api/events/${evId}/join`, { method: 'POST', token: bob });
  check('Bob 报名成功', j1.code === 0 && j1.data.joinedCount === 1, j1);

  const j1dup = await call(`/api/events/${evId}/join`, { method: 'POST', token: bob });
  check('重复报名被拒绝', j1dup.code !== 0 && j1dup.status === 400, j1dup);

  const j1host = await call(`/api/events/${evId}/join`, { method: 'POST', token: alice });
  check('发起人自己报名被拒绝', j1host.code !== 0);

  const d3 = await call(`/api/events/${evId}`, { token: bob });
  check('报名后 myStatus = joined', d3.data.myStatus === 'joined');
  check('详情 joiners 含 Bob', d3.data.joiners.some((j: any) => j.nickname === 'Bob'));

  // 塞满 3 个名额
  await call(`/api/events/${evId}/join`, { method: 'POST', token: carol });
  const j4 = await call(`/api/events/${evId}/join`, { method: 'POST', token: dave });
  check('第 3 个名额报名成功', j4.code === 0 && j4.data.joinedCount === 3, j4);

  const d4 = await call(`/api/events/${evId}`);
  check('满员后状态为 full', d4.data.status === 'full', d4.data.status);

  const extraUser = await call('/api/auth/login', { method: 'POST', body: { code: 'eve', nickname: 'Eve' } });
  const j5 = await call(`/api/events/${evId}/join`, { method: 'POST', token: extraUser.data.token });
  check('名额已满报名被拒绝', j5.code !== 0 && j5.status === 400, j5);

  // 取消报名
  const cancel1 = await call(`/api/events/${evId}/join`, { method: 'DELETE', token: bob });
  check('Bob 取消报名成功', cancel1.code === 0 && cancel1.data.joinedCount === 2, cancel1);

  const d5 = await call(`/api/events/${evId}`, { token: bob });
  check('取消后 myStatus = cancelled', d5.data.myStatus === 'cancelled');
  check('取消后不在 joiners 中', !d5.data.joiners.some((j: any) => j.nickname === 'Bob'));

  const cancel1dup = await call(`/api/events/${evId}/join`, { method: 'DELETE', token: bob });
  check('重复取消被拒绝', cancel1dup.code !== 0);

  const rejoin = await call(`/api/events/${evId}/join`, { method: 'POST', token: bob });
  check('取消后可重新报名', rejoin.code === 0 && rejoin.data.joinedCount === 3, rejoin);

  // ========== 6. 报名名单 ==========
  console.log('\n[6] 报名名单权限');
  const joinerByOther = await call(`/api/events/${evId}/joiners`, { token: bob });
  check('非发起人看名单被拒 403', joinerByOther.status === 403, joinerByOther);

  const joinerByHost = await call(`/api/events/${evId}/joiners`, { token: alice });
  check('发起人可看名单', joinerByHost.code === 0 && joinerByHost.data.total === 3, joinerByHost);
  check('名单按报名时间升序', joinerByHost.data.items.length === 3 &&
    joinerByHost.data.items[0].joinedAt <= joinerByHost.data.items[1].joinedAt);
  check('名单带活动信息', joinerByHost.data.event.capacity === 3);

  const joinerNoAuth = await call(`/api/events/${evId}/joiners`);
  check('未登录看名单返回 401', joinerNoAuth.status === 401);

  // ========== 7. 我的 ==========
  console.log('\n[7] 我的');
  const myJoined = await call('/api/events/me/events?type=joined', { token: bob });
  check('我的报名含 1 条', myJoined.data.total === 1 && myJoined.data.items[0].id === evId, myJoined.data.total);

  const myHosted = await call('/api/events/me/events?type=hosted', { token: alice });
  check('我发布的活动含 2 条', myHosted.data.total === 2, myHosted.data.total);

  const stats = await call('/api/events/me/stats', { token: alice });
  check('发起人统计正确', stats.data.hosted === 2 && stats.data.received === 3 + 0, stats.data);

  const statsBob = await call('/api/events/me/stats', { token: bob });
  check('Bob 统计：报名 1 / 发布 1', statsBob.data.joined === 1 && statsBob.data.hosted === 1, statsBob.data);

  const badType = await call('/api/events/me/events?type=xxx', { token: bob });
  check('非法 type 返回 400', badType.status === 400);

  // ========== 8. 编辑与取消 ==========
  console.log('\n[8] 编辑 / 取消活动');
  const editByOther = await call(`/api/events/${evId}`, {
    method: 'PATCH', token: bob, body: { title: '我想改标题' },
  });
  check('非发起人编辑被拒 403', editByOther.status === 403, editByOther);

  const editOk = await call(`/api/events/${evId}`, {
    method: 'PATCH', token: alice, body: { title: '周末爬山活动（改）' },
  });
  check('发起人可编辑标题', editOk.data.title === '周末爬山活动（改）', editOk.data.title);

  const editCap = await call(`/api/events/${evId}`, {
    method: 'PATCH', token: alice, body: { capacity: 1 },
  });
  check('人数上限不能小于已报名数', editCap.code !== 0, editCap);

  const cancelByOther = await call(`/api/events/${evId}`, { method: 'DELETE', token: bob });
  check('非发起人取消活动被拒 403', cancelByOther.status === 403);

  // 已结束的活动不能报名
  const db = getDb();
  db.prepare(`UPDATE events SET start_time = ?, end_time = ? WHERE id = ?`).run(
    new Date(Date.now() - 7200000).toISOString(),
    new Date(Date.now() - 3600000).toISOString(),
    endedEvId
  );
  const jEnded = await call(`/api/events/${endedEvId}/join`, { method: 'POST', token: carol });
  check('已开始的活动不能报名', jEnded.code !== 0, jEnded);

  const dEnded = await call(`/api/events/${endedEvId}`);
  check('已结束活动状态为 end', dEnded.data.status === 'end');

  const cancelEnded = await call(`/api/events/${endedEvId}`, { method: 'DELETE', token: bob });
  check('发起人可取消活动', cancelEnded.code === 0);

  const dCancelled = await call(`/api/events/${endedEvId}`);
  check('取消后不出现在列表', (await call('/api/events')).data.items.every((e: any) => e.id !== endedEvId));

  // ========== 9. 并发报名 ==========
  console.log('\n[9] 并发报名（抢最后 1 个名额）');
  const cSmall = await call('/api/events', {
    method: 'POST', token: alice,
    body: {
      title: '只有1个名额', cover: 'https://a.com/4.jpg', category: 'party',
      locationName: '深圳', capacity: 1, description: '测试并发',
      startTime: new Date(Date.now() + 5 * 86400000).toISOString(),
    },
  });
  const smallId = cSmall.data.id;

  // 造 10 个并发用户，同时抢 1 个名额
  const tokens: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = await call('/api/auth/login', { method: 'POST', body: { code: `conc${i}`, nickname: `并发${i}` } });
    tokens.push(r.data.token);
  }
  // 显式并行发起（不用 await 串行）
  const results = await Promise.all(
    tokens.map(t => call(`/api/events/${smallId}/join`, { method: 'POST', token: t }))
  );
  const successCount = results.filter(r => r.code === 0).length;
  check('10 个并发只成功 1 个', successCount === 1, { successCount, codes: results.map(r => r.code) });

  const dSmall = await call(`/api/events/${smallId}`);
  check('joinedCount 未超额（=1）', dSmall.data.joinedCount === 1, dSmall.data.joinedCount);
  check('满员状态正确', dSmall.data.status === 'full');

  const joinerSmall = await call(`/api/events/${smallId}/joiners`, { token: alice });
  check('名单实际 1 人', joinerSmall.data.total === 1, joinerSmall.data.total);

  // ========== 10. 边界 ==========
  console.log('\n[10] 边界与异常');
  const p404 = await call('/api/nothing');
  check('未知路由返回 404', p404.status === 404);

  const noCode = await call('/api/auth/login', { method: 'POST', body: {} });
  check('登录缺 code 返回 400', noCode.status === 400);

  const listNoId = await call('/api/events');
  check('列表接口无需 id 直接可用', listNoId.code === 0 && Array.isArray(listNoId.data.items));

  const weirdId = await call('/api/events/%E4%B8%AD%E6%96%87id');
  check('非法字符 id 返回 404 而非 500', weirdId.status === 404, weirdId);

  const longKw = await call('/api/events?keyword=' + 'a'.repeat(500));
  check('超长关键词不崩', longKw.code === 0);

  /* ------- 汇总 ------- */
  console.log('\n' + '='.repeat(50));
  console.log(`  通过 ${pass}  失败 ${fail}`);
  if (fail > 0) {
    console.log('  失败项：');
    failures.forEach(f => console.log(`    - ${f}`));
  }
  console.log('='.repeat(50) + '\n');

  server.close();
  getDb().close();
  process.exit(fail > 0 ? 1 : 0);
}

main().catch(e => {
  console.error('自测脚本异常：', e);
  process.exit(1);
});
