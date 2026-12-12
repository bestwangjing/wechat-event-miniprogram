/**
 * 全局配置
 *
 * 四种调试场景对应四个地址，改 `ENV` 即可切换：
 *
 *  - 'server' 已部署的云服务器（腾讯云 CVM + 远程 MySQL）
 *  - 'lan'    手机真机预览连本机后端的局域网 IP（手机和电脑同一个 WiFi）
 *  - 'dev'    微信开发者工具模拟器连本机 localhost
 *  - 'prod'   正式上线：已备案的 HTTPS 域名
 */
const ENV = 'server'; // 'server' | 'lan' | 'dev' | 'prod'

const CONFIG = {
  // 已部署的云服务器（IP 直连，无需域名备案，但不能用于小程序正式发布）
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
  // 正式上线：必须是已备案的 HTTPS 域名
  // 小程序后台「开发管理 → 开发设置 → 服务器域名」配置 request 合法域名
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
