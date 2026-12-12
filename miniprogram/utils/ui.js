/** 轻提示 */
function toast(title, icon = 'none', duration = 1800) {
  wx.showToast({ title: String(title), icon, duration, mask: false });
}

function success(title = '成功') {
  wx.showToast({ title, icon: 'success', duration: 1500 });
}

function error(title = '出错了') {
  wx.showToast({ title: String(title), icon: 'none', duration: 2200 });
}

/** 加载中，返回关闭函数 */
function loading(title = '加载中') {
  wx.showLoading({ title, mask: true });
  return () => wx.hideLoading();
}

/** 确认弹窗，返回 Promise<boolean> */
function confirm(content, title = '提示', confirmText = '确定') {
  return new Promise(resolve => {
    wx.showModal({
      title,
      content,
      confirmText,
      confirmColor: '#07c160',
      cancelColor: '#888888',
      success: r => resolve(!!r.confirm),
      fail: () => resolve(false),
    });
  });
}

/** 简单节流，防止连点 */
function throttle(fn, wait = 800) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last < wait) return;
    last = now;
    return fn.apply(this, args);
  };
}

module.exports = { toast, success, error, loading, confirm, throttle };
