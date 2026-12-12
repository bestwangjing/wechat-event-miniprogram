import express from 'express';
import cors from 'cors';
import { config, checkConfig } from './config';
import { pingDatabase } from './db';
import { authRouter } from './routes/auth.routes';
import { eventRouter } from './routes/event.routes';
import { uploadRouter } from './routes/upload.routes';
import { docsRouter } from './docs/docs.routes';
import {
  errorHandler, notFoundHandler, requestLogger, gracefulShutdown,
} from './middleware/common';

const app = express();

app.set('trust proxy', 1);

app.use(cors({
  origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map(s => s.trim()),
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// 健康检查
app.get('/api/health', async (_req, res) => {
  try {
    await pingDatabase();
    res.json({
      code: 0,
      message: 'ok',
      data: { status: 'healthy', db: 'connected', time: new Date().toISOString() },
    });
  } catch (e) {
    res.status(503).json({
      code: 9999,
      message: '数据库连接失败',
      data: { status: 'unhealthy', db: 'disconnected', error: (e as Error).message },
    });
  }
});

// 业务路由
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api/upload', uploadRouter);

// 接口文档
app.use('/docs', docsRouter);

// 根路径直接跳文档，避免看到 404
app.get('/', (_req, res) => {
  res.redirect('/docs');
});

app.use(notFoundHandler);
app.use(errorHandler);

async function bootstrap(): Promise<void> {
  checkConfig();

  const useSqlite = (process.env.DB_DRIVER || '').toLowerCase() === 'sqlite';

  try {
    await pingDatabase();
    if (useSqlite) {
      console.log(`[数据库] SQLite 文件库：${process.env.SQLITE_FILE || ':memory:'}`);
    } else {
      console.log(`[数据库] 已连接 ${config.db.host}:${config.db.port}/${config.db.database}`);
    }
  } catch (e) {
    console.error('[数据库] 连接失败：', (e as Error).message);
    console.error('请检查 .env 中的 DB_* 配置，或先执行 npm run db:init');
    process.exit(1);
  }

  // 显式绑定 0.0.0.0：默认只绑 :: 时，部分云环境的安全组 / 反向代理走 IPv4 会连不上
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log('');
    console.log('  趣聚 · 后端服务已启动');
    console.log(`  环境：${config.nodeEnv}`);
    console.log(`  数据库：${useSqlite ? 'SQLite（本地自测）' : 'MySQL'}`);
    console.log(`  地址：http://localhost:${config.port}`);
    console.log(`  健康检查：http://localhost:${config.port}/api/health`);
    console.log(`  微信登录：${config.wx.appid ? '真实模式' : 'mock 模式'}`);
    console.log(`  对象存储：${config.cos.enabled ? '已配置' : '未配置'}`);
    console.log('');
  });

  const shutdown = (sig: string) => {
    server.close(() => {});
    gracefulShutdown(sig);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();

export default app;
