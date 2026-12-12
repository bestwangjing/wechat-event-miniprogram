import crypto from 'crypto';

/** 生成短 ID：前缀 + 时间戳 36 进制 + 6 位随机 */
export function genId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = crypto.randomBytes(4).toString('hex').slice(0, 6);
  return `${prefix}_${ts}${rand}`;
}

/** 输出 ISO 时间串（带 +08:00） */
export function toISO(d: Date | string | null): string | null {
  if (!d) return null;
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** 分页参数清洗 */
export function parsePaging(query: Record<string, unknown>): { page: number; pageSize: number; offset: number } {
  const pageRaw = Number(query.page);
  const sizeRaw = Number(query.pageSize);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
  const pageSize = Number.isFinite(sizeRaw) && sizeRaw >= 1 ? Math.min(Math.floor(sizeRaw), 50) : 10;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** 去掉字符串两端空格，undefined 转 undefined */
export function trim(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? undefined : t;
}
