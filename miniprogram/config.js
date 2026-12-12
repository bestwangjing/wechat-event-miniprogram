/**
 * 全局配置
 *
 * 四个环境，改 `ENV` 切换：
 *
 *  - 'prod'    ✅ 正式环境：HTTPS 备案域名，真机/体验版/正式版唯一可用档位
 *  - 'server'  云服务器 IP 直连（HTTP，仅供开发者工具调试，真机不通）
 *  - 'lan'     本机局域网 IP（手机和电脑同一 WiFi，临时调试）
 *  - 'dev'     本机 localhost（开发者工具模拟器）
 *
 * 微信要求 request 合法域名必须是 HTTPS + ICP 备案，否则真机一律拒绝。
 * 后台需把 https://need-mechaine.top 填入「服务器域名 → request 合法域名」。
 */
const ENV = 'prod'; // 'prod' | 'server' | 'lan' | 'dev'

const CONFIG = {
  // ✅ 正式环境：走 caddy 反代，HTTPS + 备案域名
  // 后端实际在 127.0.0.1:3000，caddy 匹配 /quju/* 后剥掉前缀转发
  // 注意：域名根路径属于另一个项目，小程序接口必须带 /quju 前缀
  prod: {
    baseUrl: 'https://need-mechaine.top/quju/api',
  },
  // 云服务器 IP 直连：能跑通但不是 HTTPS，真机不通
  server: {
    baseUrl: 'http://129.211.62.7:3000/api',
  },
  // 真机调试用电脑局域网 IP，手机和电脑必须在同一个 WiFi
  lan: {
    baseUrl: 'http://192.168.2.5:3000/api',
  },
  // 开发者工具模拟器用 localhost
  dev: {
    baseUrl: 'http://localhost:3000/api',
  },
};

const CATEGORIES = [
  { key: 'sports', name: '运动健身', emoji: '🏃' },
  { key: 'outdoor', name: '户外旅行', emoji: '🌄' },
  { key: 'study', name: '学习成长', emoji: '📚' },
  { key: 'game', name: '桌游娱乐', emoji: '🎮' },
  { key: 'art', name: '文艺手工', emoji: '🎨' },
  { key: 'party', name: '聚会社交', emoji: '🥂' },
  { key: 'volunteer', name: '公益志愿', emoji: '🤝' },
];

module.exports = {
  ENV,
  baseUrl: CONFIG[ENV].baseUrl,
  CATEGORIES,
  categoryName(key) {
    const c = CATEGORIES.find(x => x.key === key);
    return c ? c.name : key;
  },
  categoryEmoji(key) {
    const c = CATEGORIES.find(x => x.key === key);
    return c ? c.emoji : '🎉';
  },
};
