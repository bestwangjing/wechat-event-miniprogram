import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/common';
import { requireAuth, optionalAuth, currentUserId } from '../middleware/auth';
import { ok } from '../response';
import { AppError, ErrCode } from '../errors';
import { parsePaging } from '../utils/helper';
import {
  CATEGORIES, listEvents, getEventDetail, createEvent, updateEvent,
  cancelEvent, joinEvent, cancelJoin, listJoiners, listMyJoined,
  listMyHosted, myStats, type Category,
} from '../services/event.service';

export const eventRouter = Router();

/** 把 zod 校验错误转成统一业务错误 */
function validate<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0];
    const field = first?.path.join('.') || '参数';
    throw new AppError(`${field}：${first?.message || '格式不正确'}`, ErrCode.PARAM_INVALID, 400);
  }
  return r.data;
}

const categoryEnum = z.enum(CATEGORIES);

const createSchema = z.object({
  title: z.string().trim().min(2, '至少 2 个字').max(80, '最多 80 个字'),
  cover: z.string().trim().url('必须是合法图片地址'),
  category: categoryEnum,
  locationName: z.string().trim().min(2, '至少 2 个字').max(100),
  address: z.string().trim().max(200).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  startTime: z.string().min(1, '必填'),
  endTime: z.string().optional(),
  capacity: z.number().int().min(1, '至少 1 人').max(10000),
  fee: z.number().int().min(0).max(100000).optional(),
  description: z.string().trim().min(1, '必填').max(5000),
});

const updateSchema = createSchema.partial();

/**
 * GET /api/events
 * query: category, keyword, status(upcoming|past|all), page, pageSize, sort
 */
eventRouter.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const paging = parsePaging(req.query as Record<string, unknown>);
    const statusRaw = String(req.query.status || 'all');
    const status = (['upcoming', 'past', 'all'].includes(statusRaw)
      ? statusRaw
      : 'all') as 'upcoming' | 'past' | 'all';
    const sortRaw = String(req.query.sort || 'start_asc');
    const sort = (['start_asc', 'start_desc', 'new'].includes(sortRaw)
      ? sortRaw
      : 'start_asc') as 'start_asc' | 'start_desc' | 'new';

    const result = await listEvents({
      category: req.query.category ? String(req.query.category) : undefined,
      keyword: req.query.keyword ? String(req.query.keyword).trim() : undefined,
      status,
      sort,
      ...paging,
    });
    ok(res, result);
  })
);

/**
 * GET /api/events/categories  分类字典
 */
eventRouter.get('/categories', (_req: Request, res: Response) => {
  const names: Record<string, string> = {
    sports: '运动健身', outdoor: '户外旅行', study: '学习成长', game: '桌游娱乐',
    art: '文艺手工', party: '聚会社交', volunteer: '公益志愿',
  };
  ok(res, CATEGORIES.map(k => ({ key: k, name: names[k] })));
});

/**
 * GET /api/me/events?type=joined|hosted
 * 注意：要放在 /:id 之前，否则被当成 id
 */
eventRouter.get(
  '/me/events',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const uid = currentUserId(req);
    const type = String(req.query.type || 'joined');
    const paging = parsePaging(req.query as Record<string, unknown>);

    if (type === 'hosted') {
      ok(res, await listMyHosted(uid, paging));
      return;
    }
    if (type === 'joined') {
      ok(res, await listMyJoined(uid, paging));
      return;
    }
    throw new AppError('type 只能是 joined 或 hosted', ErrCode.PARAM_INVALID, 400);
  })
);

/**
 * GET /api/me/stats
 */
eventRouter.get(
  '/me/stats',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    ok(res, await myStats(currentUserId(req)));
  })
);

/**
 * GET /api/events/:id
 */
eventRouter.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const detail = await getEventDetail(req.params.id, req.auth?.uid);
    ok(res, detail);
  })
);

/**
 * POST /api/events
 */
eventRouter.post(
  '/',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const input = validate(createSchema, req.body);
    const event = await createEvent(currentUserId(req), {
      ...input,
      category: input.category as Category,
    });
    res.status(201);
    ok(res, event, '发布成功');
  })
);

/**
 * PATCH /api/events/:id
 */
eventRouter.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const input = validate(updateSchema, req.body);
    const event = await updateEvent(currentUserId(req), req.params.id, {
      ...input,
      category: input.category as Category | undefined,
    });
    ok(res, event, '已更新');
  })
);

/**
 * DELETE /api/events/:id  取消/删除活动（发起人）
 */
eventRouter.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    await cancelEvent(currentUserId(req), req.params.id);
    ok(res, null, '活动已取消');
  })
);

/**
 * POST /api/events/:id/join  报名
 */
eventRouter.post(
  '/:id/join',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const r = await joinEvent(currentUserId(req), req.params.id);
    ok(res, { joinedCount: r.joinedCount }, '报名成功');
  })
);

/**
 * DELETE /api/events/:id/join  取消报名
 */
eventRouter.delete(
  '/:id/join',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const r = await cancelJoin(currentUserId(req), req.params.id);
    ok(res, { joinedCount: r.joinedCount }, '已取消报名');
  })
);

/**
 * GET /api/events/:id/joiners  报名名单（仅发起人）
 */
eventRouter.get(
  '/:id/joiners',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const paging = parsePaging(req.query as Record<string, unknown>);
    ok(res, await listJoiners(currentUserId(req), req.params.id, paging));
  })
);
