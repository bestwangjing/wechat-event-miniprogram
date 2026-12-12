const api = require('./utils/request');

App({
  globalData: {
    userInfo: null,
    /** 列表页返回详情页时置为 true，详情页 onShow 据此刷新报名态 */
    needRefreshDetail: false,
    systemInfo: null,
  },

  onLaunch() {
    // 记录系统信息（getSystemInfoSync 已废弃，用新 API）
    try {
      if (wx.getDeviceInfo) {
        this.globalData.systemInfo = {
          platform: wx.getDeviceInfo().platform,
          ...wx.getWindowInfo(),
        };
      }
    } catch (e) {
      // 忽略，不影响主流程
    }

    this.globalData.userInfo = api.getUser();

    // 有缓存就静默确认 token 是否还有效
    if (api.isLoggedIn()) {
      api
        .me()
        .then(user => {
          this.globalData.userInfo = user;
          api.setUser(user);
        })
        .catch(() => {
          api.clearAuth();
          this.globalData.userInfo = null;
        });
    }
  },

  onShow() {},

  /** 全局登录入口，页面统一走这里 */
  async login() {
    const data = await api.login();
    this.globalData.userInfo = data.user;
    return data.user;
  },
});
