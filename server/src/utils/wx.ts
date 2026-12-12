import crypto from 'crypto';
import { config } from '../config';
import { AppError, ErrCode } from '../errors';

const JSCODE2SESSION = 'https://api.weixin.qq.com/sns/jscode2session';

export interface WxSession {
  openid: string;
  unionid?: string;
  /** mock 模式下为 true，表示不是真实微信身份 */
  mock?: boolean;
}

interface WxApiResponse {
  openid?: string;
  session_key?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

/**
 * 用 wx.login 的 code 换 openid。
 * 未配置 appid 且开启 WX_MOCK_LOGIN 时，根据 code 派生出稳定 openid，便于本地调试。
 */
export async function code2Session(code: string): Promise<WxSession> {
  if (!code || typeof code !== 'string') {
    throw new AppError('缺少登录 code', ErrCode.PARAM_INVALID, 400);
  }

  const canReal = !!(config.wx.appid && config.wx.secret);
  if (!canReal && config.wx.mockLogin) {
    // mock 模式：如果 code 本身就是一个已知 openid（如种子数据里的 seed_me / seed_101），
    // 直接用它，方便本地切换身份调试；否则按哈希派生稳定 openid。
    if (/^seed_[a-z0-9_]+$/i.test(code) || /^mock_[a-f0-9]+$/i.test(code)) {
      return { openid: code, mock: true };
    }
    const hash = crypto.createHash('sha256').update(`mock:${code}`).digest('hex').slice(0, 28);
    return { openid: `mock_${hash}`, mock: true };
  }
  if (!canReal) {
    throw new AppError('服务端未配置微信小程序密钥', ErrCode.WX_LOGIN_FAILED, 500);
  }

  const url = new URL(JSCODE2SESSION);
  url.searchParams.set('appid', config.wx.appid);
  url.searchParams.set('secret', config.wx.secret);
  url.searchParams.set('js_code', code);
  url.searchParams.set('grant_type', 'authorization_code');

  let data: WxApiResponse;
  try {
    const resp = await fetch(url.toString(), { method: 'GET' });
    data = (await resp.json()) as WxApiResponse;
  } catch (e) {
    throw new AppError(`请求微信登录接口失败：${(e as Error).message}`, ErrCode.WX_LOGIN_FAILED, 502);
  }

  if (!data.openid) {
    throw new AppError(
      `微信登录失败：${data.errmsg || '未返回 openid'}（errcode=${data.errcode}）`,
      ErrCode.WX_LOGIN_FAILED,
      400
    );
  }

  return { openid: data.openid, unionid: data.unionid };
}
