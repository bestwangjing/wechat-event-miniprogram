/** 业务错误：code 非 0，httpStatus 用于 HTTP 层 */
export class AppError extends Error {
  code: number;
  httpStatus: number;
  details?: unknown;

  constructor(message: string, code = 1000, httpStatus = 400, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

/** 常用错误码 */
export const ErrCode = {
  OK: 0,
  PARAM_INVALID: 1001,
  UNAUTHORIZED: 1002,
  FORBIDDEN: 1003,
  NOT_FOUND: 1004,

  EVENT_NOT_FOUND: 2001,
  EVENT_FULL: 2002,
  EVENT_ENDED: 2003,
  EVENT_CANCELLED: 2004,
  ALREADY_JOINED: 2005,
  NOT_JOINED: 2006,
  EVENT_STARTED: 2007,
  NOT_HOST: 2008,

  WX_LOGIN_FAILED: 3001,
  UPLOAD_UNAVAILABLE: 3002,

  INTERNAL: 9999,
} as const;
