import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/common';
import { requireAuth, optionalAuth, currentUserId, signToken } from '../middleware/auth';
import { ok } from '../response';
import { code2Session } from '../utils/wx';
import { upsertByOpenid, updateProfile } from '../services/user.service';
import { trim } from '../utils/helper';
import { AppError, ErrCode } from '../errors';
import { Router } from 'express';

export const authRouter = Router();

/**
 * POST /api/auth/login
 * body: { code, nickname?, avatar? }
 * 微信 code 换 openid，首次登录自动注册，返回 JWT
 */
authRouter.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const code = trim(req.body?.code);
    if (!code) throw new AppError('缺少 code', ErrCode.PARAM_INVALID, 400);

    const session = await code2Session(code);
    const nickname = trim(req.body?.nickname);
    const avatar = trim(req.body?.avatar);

    const user = await upsertByOpenid(session.openid, session.unionid, nickname, avatar);
    const token = signToken({ uid: user.id, openid: user.openid });

    ok(res, {
      token,
      user: { id: user.id, nickname: user.nickname, avatar: user.avatar },
      mock: !!session.mock,
    });
  })
);

/**
 * PATCH /api/auth/profile
 * 更新昵称头像
 */
authRouter.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const uid = currentUserId(req);
    const nickname = trim(req.body?.nickname);
    const avatar = trim(req.body?.avatar);

    if (nickname && nickname.length > 32) {
      throw new AppError('昵称不能超过 32 个字符', ErrCode.PARAM_INVALID, 400);
    }

    const user = await updateProfile(uid, nickname, avatar);
    ok(res, { id: user.id, nickname: user.nickname, avatar: user.avatar });
  })
);

/**
 * GET /api/auth/me
 */
authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { findById } = await import('../services/user.service');
    const user = await findById(currentUserId(req));
    if (!user) throw new AppError('用户不存在', ErrCode.NOT_FOUND, 404);
    ok(res, { id: user.id, nickname: user.nickname, avatar: user.avatar });
  })
);

export { optionalAuth, requireAuth };
