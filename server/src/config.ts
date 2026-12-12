import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

function str(key: string, fallback = ''): string {
  const v = process.env[key];
  return v === undefined || v === '' ? fallback : v;
}
function num(key: string, fallback: number): number {
  const v = Number(process.env[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}
function bool(key: string, fallback = false): boolean {
  const v = (process.env[key] || '').toLowerCase();
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return fallback;
}

export const config = {
  port: num('PORT', 3000),
  nodeEnv: str('NODE_ENV', 'development'),
  isProd: str('NODE_ENV', 'development') === 'production',
  corsOrigin: str('CORS_ORIGIN', '*'),

  db: {
    host: str('DB_HOST', '127.0.0.1'),
    port: num('DB_PORT', 3306),
    user: str('DB_USER', 'root'),
    password: str('DB_PASSWORD', ''),
    database: str('DB_NAME', 'quju'),
    connectionLimit: num('DB_CONNECTION_LIMIT', 10),
  },

  jwt: {
    secret: str('JWT_SECRET', 'quju-dev-secret-change-me'),
    expiresIn: str('JWT_EXPIRES_IN', '7d'),
  },

  wx: {
    appid: str('WX_APPID'),
    secret: str('WX_SECRET'),
    mockLogin: bool('WX_MOCK_LOGIN', false),
  },

  cos: {
    secretId: str('COS_SECRET_ID'),
    secretKey: str('COS_SECRET_KEY'),
    bucket: str('COS_BUCKET'),
    region: str('COS_REGION', 'ap-guangzhou'),
    baseUrl: str('COS_BASE_URL'),
    enabled: !!(str('COS_SECRET_ID') && str('COS_SECRET_KEY') && str('COS_BUCKET')),
  },
};

// 启动前的配置体检，缺东西就说清楚缺什么
export function checkConfig(): void {
  const warnings: string[] = [];
  const fatal: string[] = [];

  if (config.jwt.secret === 'quju-dev-secret-change-me' || config.jwt.secret === 'change-me-to-a-random-64-char-string') {
    if (config.isProd) fatal.push('JWT_SECRET 仍是默认值，生产环境必须更换');
    else warnings.push('JWT_SECRET 使用默认值，仅限本地开发');
  }

  if (!config.wx.appid || !config.wx.secret) {
    if (config.wx.mockLogin) {
      warnings.push('未配置 WX_APPID / WX_SECRET，登录走 mock 模式（无法获取真实微信身份）');
    } else {
      fatal.push('缺少 WX_APPID / WX_SECRET，且未开启 WX_MOCK_LOGIN');
    }
  }

  if (!config.cos.enabled) {
    warnings.push('COS 未配置，图片上传接口将不可用');
  }

  warnings.forEach(w => console.warn(`[配置警告] ${w}`));
  if (fatal.length) {
    fatal.forEach(f => console.error(`[配置错误] ${f}`));
    process.exit(1);
  }
}
