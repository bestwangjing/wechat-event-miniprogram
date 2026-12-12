import { RowDataPacket } from 'mysql2/promise';
import { query, queryOne, execute } from '../db';
import { AppError, ErrCode } from '../errors';
import { genId, toISO } from '../utils/helper';

export interface UserRow extends RowDataPacket {
  id: string;
  openid: string;
  unionid: string | null;
  nickname: string;
  avatar: string;
  created_at: Date;
}

export interface UserDTO {
  id: string;
  nickname: string;
  avatar: string;
}

export function toUserDTO(row: Pick<UserRow, 'id' | 'nickname' | 'avatar'>): UserDTO {
  return { id: row.id, nickname: row.nickname || '微信用户', avatar: row.avatar || '' };
}

/** 按 openid 查用户 */
export async function findByOpenid(openid: string): Promise<UserRow | null> {
  return queryOne<UserRow>('SELECT * FROM users WHERE openid = ? LIMIT 1', [openid]);
}

/** 按 ID 查用户 */
export async function findById(id: string): Promise<UserRow | null> {
  return queryOne<UserRow>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
}

/**
 * 登录即注册：openid 不存在则创建。
 * nickname / avatar 只在用户授权拿到时更新，避免把已有资料覆盖成默认值。
 */
export async function upsertByOpenid(
  openid: string,
  unionid: string | undefined,
  nickname: string | undefined,
  avatar: string | undefined
): Promise<UserRow> {
  const existing = await findByOpenid(openid);

  if (existing) {
    const sets: string[] = [];
    const params: unknown[] = [];
    if (nickname && nickname !== existing.nickname) {
      sets.push('nickname = ?');
      params.push(nickname);
    }
    if (avatar && avatar !== existing.avatar) {
      sets.push('avatar = ?');
      params.push(avatar);
    }
    if (unionid && !existing.unionid) {
      sets.push('unionid = ?');
      params.push(unionid);
    }
    if (sets.length) {
      params.push(existing.id);
      await execute(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
      return (await findById(existing.id))!;
    }
    return existing;
  }

  const id = genId('u');
  const finalNickname = nickname || `用户${id.slice(-4)}`;

  await execute(
    `INSERT INTO users (id, openid, unionid, nickname, avatar, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [id, openid, unionid || null, finalNickname, avatar || '']
  );

  return (await findById(id))!;
}

/** 更新个人资料 */
export async function updateProfile(
  id: string,
  nickname?: string,
  avatar?: string
): Promise<UserRow> {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (nickname !== undefined) {
    sets.push('nickname = ?');
    params.push(nickname);
  }
  if (avatar !== undefined) {
    sets.push('avatar = ?');
    params.push(avatar);
  }
  if (sets.length) {
    params.push(id);
    await execute(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
  }
  const row = await findById(id);
  if (!row) throw new AppError('用户不存在', ErrCode.NOT_FOUND, 404);
  return row;
}

/** 批量查用户，返回 Map<id, UserDTO> */
export async function loadUsersMap(ids: string[]): Promise<Map<string, UserDTO>> {
  const map = new Map<string, UserDTO>();
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return map;

  const placeholders = uniq.map(() => '?').join(',');
  const rows = await query<UserRow>(
    `SELECT id, nickname, avatar FROM users WHERE id IN (${placeholders})`,
    uniq
  );
  rows.forEach(r => map.set(r.id, toUserDTO(r)));
  return map;
}

export { toISO };
