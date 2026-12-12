import { RowDataPacket, PoolConnection } from 'mysql2/promise';
import { query, queryOne, execute, transaction } from '../db';
import { AppError, ErrCode } from '../errors';
import { genId, toISO } from '../utils/helper';
import { loadUsersMap, toUserDTO, UserDTO } from './user.service';

export const CATEGORIES = [
  'sports', 'outdoor', 'study', 'game', 'art', 'party', 'volunteer',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventRow extends RowDataPacket {
  id: string;
  host_id: string;
  title: string;
  cover: string;
  category: Category;
  location_name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  start_time: Date;
  end_time: Date;
  capacity: number;
  joined_count: number;
  fee: number;
  description: string;
  status: 'published' | 'cancelled' | 'deleted';
  created_at: Date;
  updated_at: Date;
}

export type EventStatusView = 'open' | 'full' | 'end' | 'cancelled';

export interface EventDTO {
  id: string;
  title: string;
  cover: string;
  category: Category;
  locationName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  startTime: string;
  endTime: string;
  capacity: number;
  joinedCount: number;
  remaining: number;
  fee: number;
  description: string;
  host: UserDTO;
  status: EventStatusView;
  createdAt: string;
}

export interface EventDetailDTO extends EventDTO {
  joiners: Array<UserDTO & { joinedAt: string }>;
  myStatus: 'joined' | 'cancelled' | 'none';
  isHost: boolean;
}

/** 视图状态：报名中 / 已满员 / 已结束 / 已取消 */
export function statusView(ev: Pick<EventRow, 'status' | 'start_time' | 'end_time' | 'capacity' | 'joined_count'>): EventStatusView {
  if (ev.status === 'cancelled') return 'cancelled';
  if (ev.status === 'deleted') return 'cancelled';
  const now = Date.now();
  if (now > new Date(ev.end_time).getTime()) return 'end';
  if (ev.joined_count >= ev.capacity) return 'full';
  return 'open';
}

function toEventDTO(row: EventRow, host: UserDTO): EventDTO {
  return {
    id: row.id,
    title: row.title,
    cover: row.cover,
    category: row.category,
    locationName: row.location_name,
    address: row.address,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    startTime: toISO(row.start_time)!,
    endTime: toISO(row.end_time)!,
    capacity: row.capacity,
    joinedCount: row.joined_count,
    remaining: Math.max(0, row.capacity - row.joined_count),
    fee: row.fee,
    description: row.description,
    host,
    status: statusView(row),
    createdAt: toISO(row.created_at)!,
  };
}

/** 批量转 DTO（自动补 host 信息） */
async function attachHosts(rows: EventRow[]): Promise<EventDTO[]> {
  if (!rows.length) return [];
  const usersMap = await loadUsersMap(rows.map(r => r.host_id));
  return rows.map(r =>
    toEventDTO(
      r,
      usersMap.get(r.host_id) || { id: r.host_id, nickname: '已注销用户', avatar: '' }
    )
  );
}

/** 按时间排序的排序字段白名单 */
const SORTABLE = { start_asc: 'e.start_time ASC', start_desc: 'e.start_time DESC', new: 'e.created_at DESC' } as const;

export interface ListParams {
  category?: string;
  keyword?: string;
  status?: 'upcoming' | 'past' | 'all';
  page: number;
  pageSize: number;
  offset: number;
  sort?: keyof typeof SORTABLE;
}

export async function listEvents(p: ListParams): Promise<{ items: EventDTO[]; total: number; page: number; pageSize: number }> {
  const where: string[] = [`e.status = 'published'`];
  const params: unknown[] = [];

  if (p.category && (CATEGORIES as readonly string[]).includes(p.category)) {
    where.push('e.category = ?');
    params.push(p.category);
  }
  if (p.keyword) {
    where.push('(e.title LIKE ? OR e.location_name LIKE ? OR e.description LIKE ?)');
    const like = `%${p.keyword}%`;
    params.push(like, like, like);
  }
  if (p.status === 'upcoming') {
    where.push('e.end_time >= NOW()');
  } else if (p.status === 'past') {
    where.push('e.end_time < NOW()');
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;

  const totalRow = await queryOne<RowDataPacket & { total: number }>(
    `SELECT COUNT(*) AS total FROM events e ${whereSql}`,
    params
  );
  const total = Number(totalRow?.total || 0);

  const orderBy = SORTABLE[p.sort || 'start_asc'];
  const rows = await query<EventRow>(
    `SELECT e.* FROM events e ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, p.pageSize, p.offset]
  );

  return { items: await attachHosts(rows), total, page: p.page, pageSize: p.pageSize };
}

async function findEventRow(id: string): Promise<EventRow | null> {
  return queryOne<EventRow>('SELECT * FROM events WHERE id = ? LIMIT 1', [id]);
}

export async function getEventDetail(id: string, viewerId?: string): Promise<EventDetailDTO> {
  const row = await findEventRow(id);
  if (!row || row.status === 'deleted') {
    throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
  }

  const usersMap = await loadUsersMap([row.host_id]);
  const base = toEventDTO(
    row,
    usersMap.get(row.host_id) || { id: row.host_id, nickname: '已注销用户', avatar: '' }
  );

  const joinerRows = await query<RowDataPacket & { user_id: string; created_at: Date }>(
    `SELECT user_id, created_at FROM enrollments
     WHERE event_id = ? AND status = 'joined'
     ORDER BY created_at ASC`,
    [id]
  );

  const joinerUsers = await loadUsersMap(joinerRows.map(j => j.user_id));
  const joiners = joinerRows.map(j => {
    const u = joinerUsers.get(j.user_id) || { id: j.user_id, nickname: '已注销用户', avatar: '' };
    return { ...u, joinedAt: toISO(j.created_at)! };
  });

  let myStatus: 'joined' | 'cancelled' | 'none' = 'none';
  if (viewerId) {
    const my = await queryOne<RowDataPacket & { status: string }>(
      `SELECT status FROM enrollments WHERE event_id = ? AND user_id = ? LIMIT 1`,
      [id, viewerId]
    );
    if (my) myStatus = my.status === 'joined' ? 'joined' : 'cancelled';
  }

  return {
    ...base,
    // 详情页只回前 10 个报名者，完整名单走 /joiners 接口（仅发起人可看）
    joiners: joiners.slice(0, 10),
    myStatus,
    isHost: !!viewerId && viewerId === row.host_id,
  };
}

export interface CreateEventInput {
  title: string;
  cover: string;
  category: Category;
  locationName: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  startTime: string;
  endTime?: string;
  capacity: number;
  fee?: number;
  description: string;
}

const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;

export async function createEvent(hostId: string, input: CreateEventInput): Promise<EventDTO> {
  const start = new Date(input.startTime);
  if (Number.isNaN(start.getTime())) {
    throw new AppError('开始时间格式不正确', ErrCode.PARAM_INVALID, 400);
  }
  if (start.getTime() < Date.now() - 60_000) {
    throw new AppError('开始时间不能早于当前时间', ErrCode.PARAM_INVALID, 400);
  }

  let end: Date;
  if (input.endTime) {
    end = new Date(input.endTime);
    if (Number.isNaN(end.getTime())) {
      throw new AppError('结束时间格式不正确', ErrCode.PARAM_INVALID, 400);
    }
    if (end.getTime() <= start.getTime()) {
      throw new AppError('结束时间必须晚于开始时间', ErrCode.PARAM_INVALID, 400);
    }
  } else {
    end = new Date(start.getTime() + DEFAULT_DURATION_MS);
  }

  const id = genId('e');
  await execute(
    `INSERT INTO events
      (id, host_id, title, cover, category, location_name, address, latitude, longitude,
       start_time, end_time, capacity, joined_count, fee, description, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'published', NOW(), NOW())`,
    [
      id, hostId, input.title, input.cover, input.category,
      input.locationName, input.address || '', input.latitude ?? null, input.longitude ?? null,
      start, end, input.capacity, input.fee ?? 0, input.description,
    ]
  );

  const row = await findEventRow(id);
  const usersMap = await loadUsersMap([hostId]);
  return toEventDTO(row!, usersMap.get(hostId)!);
}

export async function updateEvent(
  userId: string,
  eventId: string,
  patch: Partial<CreateEventInput>
): Promise<EventDTO> {
  const row = await findEventRow(eventId);
  if (!row || row.status === 'deleted') {
    throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
  }
  if (row.host_id !== userId) {
    throw new AppError('只有发起人可以编辑活动', ErrCode.FORBIDDEN, 403);
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  const put = (col: string, val: unknown) => {
    sets.push(`${col} = ?`);
    params.push(val);
  };

  if (patch.title !== undefined) put('title', patch.title);
  if (patch.cover !== undefined) put('cover', patch.cover);
  if (patch.category !== undefined) put('category', patch.category);
  if (patch.locationName !== undefined) put('location_name', patch.locationName);
  if (patch.address !== undefined) put('address', patch.address);
  if (patch.latitude !== undefined) put('latitude', patch.latitude ?? null);
  if (patch.longitude !== undefined) put('longitude', patch.longitude ?? null);
  if (patch.description !== undefined) put('description', patch.description);
  if (patch.fee !== undefined) put('fee', patch.fee);

  if (patch.startTime !== undefined) {
    const s = new Date(patch.startTime);
    if (Number.isNaN(s.getTime())) throw new AppError('开始时间格式不正确', ErrCode.PARAM_INVALID, 400);
    put('start_time', s);
  }
  if (patch.endTime !== undefined) {
    const e = new Date(patch.endTime);
    if (Number.isNaN(e.getTime())) throw new AppError('结束时间格式不正确', ErrCode.PARAM_INVALID, 400);
    put('end_time', e);
  }
  if (patch.capacity !== undefined) {
    if (patch.capacity < row.joined_count) {
      throw new AppError(`人数上限不能小于已报名人数（${row.joined_count}）`, ErrCode.PARAM_INVALID, 400);
    }
    put('capacity', patch.capacity);
  }

  if (sets.length) {
    sets.push('updated_at = NOW()');
    params.push(eventId);
    await execute(`UPDATE events SET ${sets.join(', ')} WHERE id = ?`, params);
  }

  const fresh = await findEventRow(eventId);
  const usersMap = await loadUsersMap([fresh!.host_id]);
  return toEventDTO(fresh!, usersMap.get(fresh!.host_id)!);
}

export async function cancelEvent(userId: string, eventId: string): Promise<void> {
  const row = await findEventRow(eventId);
  if (!row || row.status === 'deleted') {
    throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
  }
  if (row.host_id !== userId) {
    throw new AppError('只有发起人可以取消活动', ErrCode.FORBIDDEN, 403);
  }
  await execute(`UPDATE events SET status = 'deleted', updated_at = NOW() WHERE id = ?`, [eventId]);
}

/* ============================================================
   报名 / 取消报名  —— 并发安全的核心
   ============================================================ */

/**
 * 报名。
 * 关键：用「条件 UPDATE」占位，changedRows=0 说明名额已满或活动不可报名，
 * 避免「先查后插」的竞态导致超额。唯一索引 (event_id,user_id) 兜底防重复。
 */
export async function joinEvent(userId: string, eventId: string): Promise<{ joinedCount: number }> {
  return transaction(async (conn: PoolConnection) => {
    // 行锁读取，拿到最新状态
    const [rows] = await conn.query<EventRow[]>(
      `SELECT * FROM events WHERE id = ? FOR UPDATE`,
      [eventId]
    );
    const ev = rows[0];
    if (!ev || ev.status === 'deleted') {
      throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
    }
    if (ev.status === 'cancelled') {
      throw new AppError('活动已被发起人取消', ErrCode.EVENT_CANCELLED, 400);
    }
    if (ev.host_id === userId) {
      throw new AppError('你是发起人，无需报名', ErrCode.PARAM_INVALID, 400);
    }
    if (new Date(ev.start_time).getTime() <= Date.now()) {
      throw new AppError('活动已开始，无法报名', ErrCode.EVENT_STARTED, 400);
    }

    const [myRows] = await conn.query<(RowDataPacket & { id: number; status: string })[]>(
      `SELECT id, status FROM enrollments WHERE event_id = ? AND user_id = ? LIMIT 1`,
      [eventId, userId]
    );
    const mine = myRows[0];
    if (mine && mine.status === 'joined') {
      throw new AppError('你已经报名了', ErrCode.ALREADY_JOINED, 400);
    }

    // 条件占位：名额已满则影响 0 行
    const [upd] = await conn.execute<import('mysql2/promise').ResultSetHeader>(
      `UPDATE events SET joined_count = joined_count + 1, updated_at = NOW()
       WHERE id = ? AND status = 'published' AND joined_count < capacity`,
      [eventId]
    );
    if (upd.affectedRows === 0) {
      throw new AppError('手慢了，名额刚被抢完', ErrCode.EVENT_FULL, 400);
    }

    // 之前取消过的，复用原行
    if (mine) {
      await conn.execute(
        `UPDATE enrollments SET status = 'joined', updated_at = NOW() WHERE id = ?`,
        [mine.id]
      );
    } else {
      await conn.execute(
        `INSERT INTO enrollments (event_id, user_id, status, created_at, updated_at)
         VALUES (?, ?, 'joined', NOW(), NOW())`,
        [eventId, userId]
      );
    }

    const [after] = await conn.query<(RowDataPacket & { joined_count: number })[]>(
      `SELECT joined_count FROM events WHERE id = ?`,
      [eventId]
    );
    return { joinedCount: after[0].joined_count };
  });
}

/** 取消报名：只允许活动开始前 */
export async function cancelJoin(userId: string, eventId: string): Promise<{ joinedCount: number }> {
  return transaction(async (conn: PoolConnection) => {
    const [rows] = await conn.query<EventRow[]>(
      `SELECT * FROM events WHERE id = ? FOR UPDATE`,
      [eventId]
    );
    const ev = rows[0];
    if (!ev || ev.status === 'deleted') {
      throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
    }
    if (new Date(ev.start_time).getTime() <= Date.now()) {
      throw new AppError('活动已开始，无法取消报名', ErrCode.EVENT_STARTED, 400);
    }

    const [myRows] = await conn.query<(RowDataPacket & { id: number; status: string })[]>(
      `SELECT id, status FROM enrollments WHERE event_id = ? AND user_id = ? LIMIT 1`,
      [eventId, userId]
    );
    const mine = myRows[0];
    if (!mine || mine.status !== 'joined') {
      throw new AppError('你还没有报名这个活动', ErrCode.NOT_JOINED, 400);
    }

    await conn.execute(
      `UPDATE enrollments SET status = 'cancelled', updated_at = NOW() WHERE id = ?`,
      [mine.id]
    );
    await conn.execute(
      `UPDATE events SET joined_count = GREATEST(joined_count - 1, 0), updated_at = NOW() WHERE id = ?`,
      [eventId]
    );

    const [after] = await conn.query<(RowDataPacket & { joined_count: number })[]>(
      `SELECT joined_count FROM events WHERE id = ?`,
      [eventId]
    );
    return { joinedCount: after[0].joined_count };
  });
}

/** 报名名单 —— 仅发起人可见 */
export async function listJoiners(
  userId: string,
  eventId: string,
  p: { page: number; pageSize: number; offset: number }
): Promise<{
  event: { id: string; title: string; capacity: number; joinedCount: number };
  items: Array<UserDTO & { joinedAt: string }>;
  total: number;
  page: number;
  pageSize: number;
}> {
  const row = await findEventRow(eventId);
  if (!row || row.status === 'deleted') {
    throw new AppError('活动不存在或已删除', ErrCode.EVENT_NOT_FOUND, 404);
  }
  if (row.host_id !== userId) {
    throw new AppError('只有发起人可以查看报名名单', ErrCode.NOT_HOST, 403);
  }

  const totalRow = await queryOne<RowDataPacket & { total: number }>(
    `SELECT COUNT(*) AS total FROM enrollments WHERE event_id = ? AND status = 'joined'`,
    [eventId]
  );
  const total = Number(totalRow?.total || 0);

  const rows = await query<RowDataPacket & { user_id: string; created_at: Date }>(
    `SELECT user_id, created_at FROM enrollments
     WHERE event_id = ? AND status = 'joined'
     ORDER BY created_at ASC
     LIMIT ? OFFSET ?`,
    [eventId, p.pageSize, p.offset]
  );

  const usersMap = await loadUsersMap(rows.map(r => r.user_id));
  const items = rows.map(r => {
    const u = usersMap.get(r.user_id) || { id: r.user_id, nickname: '已注销用户', avatar: '' };
    return { ...u, joinedAt: toISO(r.created_at)! };
  });

  return {
    event: { id: row.id, title: row.title, capacity: row.capacity, joinedCount: row.joined_count },
    items,
    total,
    page: p.page,
    pageSize: p.pageSize,
  };
}

/** 我的报名（含已结束） */
export async function listMyJoined(
  userId: string,
  p: { page: number; pageSize: number; offset: number }
): Promise<{ items: EventDTO[]; total: number; page: number; pageSize: number }> {
  const totalRow = await queryOne<RowDataPacket & { total: number }>(
    `SELECT COUNT(*) AS total FROM enrollments en
     JOIN events e ON e.id = en.event_id
     WHERE en.user_id = ? AND en.status = 'joined' AND e.status != 'deleted'`,
    [userId]
  );
  const total = Number(totalRow?.total || 0);

  const rows = await query<EventRow>(
    `SELECT e.* FROM enrollments en
     JOIN events e ON e.id = en.event_id
     WHERE en.user_id = ? AND en.status = 'joined' AND e.status != 'deleted'
     ORDER BY e.start_time ASC
     LIMIT ? OFFSET ?`,
    [userId, p.pageSize, p.offset]
  );

  return { items: await attachHosts(rows), total, page: p.page, pageSize: p.pageSize };
}

/** 我发布的活动 */
export async function listMyHosted(
  userId: string,
  p: { page: number; pageSize: number; offset: number }
): Promise<{ items: EventDTO[]; total: number; page: number; pageSize: number }> {
  const totalRow = await queryOne<RowDataPacket & { total: number }>(
    `SELECT COUNT(*) AS total FROM events WHERE host_id = ? AND status != 'deleted'`,
    [userId]
  );
  const total = Number(totalRow?.total || 0);

  const rows = await query<EventRow>(
    `SELECT * FROM events WHERE host_id = ? AND status != 'deleted'
     ORDER BY start_time DESC LIMIT ? OFFSET ?`,
    [userId, p.pageSize, p.offset]
  );

  return { items: await attachHosts(rows), total, page: p.page, pageSize: p.pageSize };
}

/** 我的统计 */
export async function myStats(userId: string): Promise<{ joined: number; hosted: number; received: number }> {
  const joinedRow = await queryOne<RowDataPacket & { c: number }>(
    `SELECT COUNT(*) AS c FROM enrollments en JOIN events e ON e.id = en.event_id
     WHERE en.user_id = ? AND en.status = 'joined' AND e.status != 'deleted' AND e.end_time >= NOW()`,
    [userId]
  );
  const hostedRow = await queryOne<RowDataPacket & { c: number }>(
    `SELECT COUNT(*) AS c FROM events WHERE host_id = ? AND status != 'deleted'`,
    [userId]
  );
  const receivedRow = await queryOne<RowDataPacket & { c: number }>(
    `SELECT COALESCE(SUM(e.joined_count), 0) AS c FROM events e
     WHERE e.host_id = ? AND e.status != 'deleted'`,
    [userId]
  );
  return {
    joined: Number(joinedRow?.c || 0),
    hosted: Number(hostedRow?.c || 0),
    received: Number(receivedRow?.c || 0),
  };
}

export { toUserDTO };
