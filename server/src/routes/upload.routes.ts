import crypto from 'crypto';
import { Router, type Request, type Response } from 'express';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/common';
import { ok } from '../response';
import { AppError, ErrCode } from '../errors';
import { config } from '../config';
import { genId } from '../utils/helper';

export const uploadRouter = Router();

/**
 * COS PUT Object 签名（签名算法 v5）
 * 关键点：密钥只在服务端参与计算，客户端只拿到算好的 Authorization，
 *        临时密钥的有效期与权限范围由 STS 控制。
 */
export function signCosPut(opts: {
  secretId: string;
  secretKey: string;
  method: string;
  key: string;
  bucket: string;
  region: string;
  contentType: string;
  startTime: number;
  expiredTime: number;
  sessionToken?: string;
}): string {
  const { secretId, secretKey, method, key, bucket, region, contentType, startTime, expiredTime } = opts;

  const keyTime = `${startTime};${expiredTime}`;
  const encPath = `/${key.split('/').map(encodeURIComponent).join('/')}`;

  // 需要参与签名的参数
  const headers: Record<string, string> = {
    'content-type': contentType,
  };
  if (opts.sessionToken) headers['x-cos-security-token'] = opts.sessionToken;

  const headerKeys = Object.keys(headers).sort();
  const headerList = headerKeys.join(';');
  const httpHeaders = headerKeys.map(k => `${k}=${encodeURIComponent(headers[k])}`).join('&');

  const httpString = [method.toLowerCase(), encPath, '', httpHeaders, ''].join('\n');
  const sha1HttpString = crypto.createHash('sha1').update(httpString).digest('hex');
  const stringToSign = ['sha1', keyTime, sha1HttpString, ''].join('\n');

  const signKey = crypto.createHmac('sha1', secretKey).update(keyTime).digest('hex');
  const signature = crypto.createHmac('sha1', signKey).update(stringToSign).digest('hex');

  return [
    'q-sign-algorithm=sha1',
    `q-ak=${secretId}`,
    `q-sign-time=${keyTime}`,
    `q-key-time=${keyTime}`,
    `q-header-list=${headerList}`,
    `q-url-param-list=`,
    `q-signature=${signature}`,
  ].join('&');
}

/**
 * POST /api/upload/signature
 * body: { ext }
 * 返回预签名上传地址 + 访问地址
 */
uploadRouter.post(
  '/signature',
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    if (!config.cos.enabled) {
      throw new AppError(
        '服务端未配置对象存储，暂不支持上传。请配置 COS_SECRET_ID / COS_SECRET_KEY / COS_BUCKET',
        ErrCode.UPLOAD_UNAVAILABLE,
        503
      );
    }

    const ext = (String(req.body?.ext || 'jpg').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg').slice(0, 5);
    const day = new Date().toISOString().slice(0, 10);
    const key = `events/${day}/${genId('img')}.${ext}`;

    const baseUrl = config.cos.baseUrl
      ? config.cos.baseUrl.replace(/\/$/, '')
      : `https://${config.cos.bucket}.cos.${config.cos.region}.myqcloud.com`;

    const now = Math.floor(Date.now() / 1000);
    const expired = now + 900; // 15 分钟有效
    const contentType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

    const authorization = signCosPut({
      secretId: config.cos.secretId,
      secretKey: config.cos.secretKey,
      method: 'PUT',
      key,
      bucket: config.cos.bucket,
      region: config.cos.region,
      contentType,
      startTime: now,
      expiredTime: expired,
    });

    ok(res, {
      key,
      uploadUrl: `${baseUrl}/${key}`,
      url: `${baseUrl}/${key}`,
      authorization,
      contentType,
      expiresAt: expired * 1000,
    });
  })
);

/**
 * POST /api/upload/signature/sts
 * 备用方案：STS 临时密钥（如需分片上传/断点续传可切到这个）
 */
uploadRouter.post(
  '/signature/sts',
  requireAuth,
  asyncHandler(async (_req: Request, res: Response) => {
    if (!config.cos.enabled) {
      throw new AppError('服务端未配置对象存储', ErrCode.UPLOAD_UNAVAILABLE, 503);
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const STS = require('qcloud-cos-sts');
    const policy = {
      version: '2.0',
      statement: [
        {
          action: [
            'name/cos:PutObject',
            'name/cos:PostObject',
            'name/cos:InitiateMultipartUpload',
            'name/cos:UploadPart',
            'name/cos:CompleteMultipartUpload',
          ],
          effect: 'allow',
          resource: [`qcs::cos:${config.cos.region}:uid/*:${config.cos.bucket}/events/*`],
        },
      ],
    };

    const credentials = await new Promise<Record<string, unknown>>((resolve, reject) => {
      STS.getCredential(
        {
          secretId: config.cos.secretId,
          secretKey: config.cos.secretKey,
          region: config.cos.region,
          policy,
          durationSeconds: 900,
        },
        (err: Error | null, cred: Record<string, unknown>) => (err ? reject(err) : resolve(cred))
      );
    });

    ok(res, credentials);
  })
);
