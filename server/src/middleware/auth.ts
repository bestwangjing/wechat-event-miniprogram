import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AppError, ErrCode } from '../errors';

export interface AuthPayload {
  uid: string;
  openid: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
}

function parseToken(req: Request): AuthPayload | null {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwt.secret) as AuthPayload;
  } catch {
    return null;
  }
}

/** 必须登录 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const auth = parseToken(req);
  if (!auth) {
    next(new AppError('请先登录', ErrCode.UNAUTHORIZED, 401));
    return;
  }
  req.auth = auth;
  next();
}

/** 可选登录：有 token 就解析，没有也放行 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const auth = parseToken(req);
  if (auth) req.auth = auth;
  next();
}

/** 当前用户 ID，用于业务层；配合 requireAuth 使用 */
export function currentUserId(req: Request): string {
  if (!req.auth) throw new AppError('请先登录', ErrCode.UNAUTHORIZED, 401);
  return req.auth.uid;
}
