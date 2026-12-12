/**
 * 全局配置
 * 开发阶段：baseUrl 指向本机后端，并在微信开发者工具里勾选
 *          「详情 → 本地设置 → 不校验合法域名」
 * 上线前：改成已备案的 HTTPS 域名，并在小程序后台
 *        「开发管理 → 开发设置 → 服务器域名」里配置 request 合法域名
 */
const ENV = 'dev'; // dev | prod

const CONFIG = {
  dev: {
    baseUrl: 'http://localhost:3000/api',
  },
  prod: {
    baseUrl: 'https://your-domain.com/api',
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
