import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { AppError, ErrCode } from '../errors';
import { pool } from '../db';
import { config } from '../config';

/** 包装 async handler，异常自动转交错误中间件 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

/** 统一错误处理 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.httpStatus).json({
      code: err.code,
      message: err.message,
      data: err.details ?? null,
    });
    return;
  }

  // JSON 解析失败
  if (err instanceof SyntaxError && 'body' in (err as object)) {
    res.status(400).json({ code: ErrCode.PARAM_INVALID, message: '请求体不是合法 JSON', data: null });
    return;
  }

  console.error('[未捕获异常]', err);
  res.status(500).json({
    code: ErrCode.INTERNAL,
    message: config.isProd ? '服务器内部错误' : String((err as Error)?.message || err),
    data: null,
  });
}

/** 404 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    code: ErrCode.NOT_FOUND,
    message: `接口不存在：${req.method} ${req.path}`,
    data: null,
  });
}

/** 简易请求日志 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    // 健康检查不刷屏
    if (req.path === '/api/health') return;
    const flag = res.statusCode >= 400 ? '!' : ' ';
    console.log(`${flag} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
}

/** 优雅关闭 */
export async function gracefulShutdown(signal: string): Promise<void> {
  console.log(`\n收到 ${signal}，正在关闭...`);
  try {
    await pool.end();
    console.log('数据库连接池已关闭');
  } catch (e) {
    console.error('关闭连接池失败', e);
  }
  process.exit(0);
}
