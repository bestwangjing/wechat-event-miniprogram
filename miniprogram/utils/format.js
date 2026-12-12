/** 时间与文案格式化 */

function pad(n) {
  return String(n).padStart(2, '0');
}

function toDate(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  // 兼容 iOS 不支持 2026-01-01 10:00:00 格式，统一换成斜杠
  const s = String(v).replace(/-/g, '/').replace('T', ' ').replace(/\.\d+Z?$/, '');
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** 2026-12-14 05:30 */
function fullTime(v) {
  const d = toDate(v);
  if (!d) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 12月14日 05:30 */
function shortTime(v) {
  const d = toDate(v);
  if (!d) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 12月14日 周一 05:30 */
function timeWithWeek(v) {
  const d = toDate(v);
  if (!d) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 今天 18:00 / 明天 09:00 / 3天后 10:00 */
function humanTime(v) {
  const d = toDate(v);
  if (!d) return '';
  const now = new Date();
  const startOfDay = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(d) - startOfDay(now)) / 86400000);
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  if (dayDiff === 0) return `今天 ${hm}`;
  if (dayDiff === 1) return `明天 ${hm}`;
  if (dayDiff === 2) return `后天 ${hm}`;
  if (dayDiff === -1) return `昨天 ${hm}`;
  if (dayDiff > 2 && dayDiff < 7) return `${dayDiff}天后 ${hm}`;
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
}

/** 相对时间：3分钟前 / 2小时前 / 3天前 */
function timeAgo(v) {
  const d = toDate(v);
  if (!d) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  if (diff < 86400000 * 30) return `${Math.floor(diff / 86400000)}天前`;
  return fullTime(v).slice(0, 10);
}

/** 费用展示 */
function feeText(fee) {
  const n = Number(fee) || 0;
  return n > 0 ? `¥${n}/人` : '免费';
}

/** 状态标签 */
const STATUS_TEXT = {
  open: { text: '报名中', cls: 'st-open' },
  full: { text: '已满员', cls: 'st-full' },
  end: { text: '已结束', cls: 'st-end' },
  cancelled: { text: '已取消', cls: 'st-end' },
};

function statusInfo(status) {
  return STATUS_TEXT[status] || STATUS_TEXT.open;
}

/** 日期转 datetime-local 需要的格式：2026-12-14T05:30 */
function toLocalInput(v) {
  const d = toDate(v);
  if (!d) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

module.exports = {
  pad,
  toDate,
  fullTime,
  shortTime,
  timeWithWeek,
  humanTime,
  timeAgo,
  feeText,
  statusInfo,
  toLocalInput,
};
