import type { Response } from 'express';
import { ErrCode } from './errors';

export interface ApiOk<T> {
  code: 0;
  message: string;
  data: T;
}

export function ok<T>(res: Response, data: T, message = 'ok'): void {
  res.json({ code: ErrCode.OK, message, data } satisfies ApiOk<T>);
}
