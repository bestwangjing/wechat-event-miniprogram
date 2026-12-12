const api = require('../../utils/request');
const ui = require('../../utils/ui');

const FAV_KEY = 'quju_favs';

Page({
  data: {
    loggedIn: false,
    user: { nickname: '', avatar: '' },
    stats: { joined: 0, hosted: 0, received: 0 },
  },

  onShow() {
    this.refreshState();
  },

  onPullDownRefresh() {
    this.refreshState().finally(() => wx.stopPullDownRefresh());
  },

  async refreshState() {
    const loggedIn = api.isLoggedIn();
    const user = api.getUser() || { nickname: '', avatar: '' };
    this.setData({ loggedIn, user });

    if (!loggedIn) {
      this.setData({ stats: { joined: 0, hosted: 0, received: 0 } });
      return;
    }

    try {
      const stats = await api.myStats();
      this.setData({ stats });
    } catch (e) {
      // token 过期等，静默降级
      if (e.statusCode === 401) {
        this.setData({ loggedIn: false, user: { nickname: '', avatar: '' } });
      }
    }
  },

  async onLogin() {
    const close = ui.loading('登录中');
    try {
      const user = await api.ensureLogin();
      this.setData({ loggedIn: true, user });
      ui.success('登录成功');
      this.refreshState();
    } catch (e) {
      ui.error(e.message || '登录失败');
    } finally {
      close();
    }
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '退出后需要重新授权才能报名和发布活动',
      confirmColor: '#fa5151',
      success: r => {
        if (!r.confirm) return;
        api.clearAuth();
        const app = getApp();
        if (app && app.globalData) app.globalData.userInfo = null;
        this.setData({
          loggedIn: false,
          user: { nickname: '', avatar: '' },
          stats: { joined: 0, hosted: 0, received: 0 },
        });
        ui.toast('已退出登录');
      },
    });
  },

  onEditProfile() {
    if (!this.data.loggedIn) {
      this.onLogin();
      return;
    }
    // 微信新版头像昵称填写能力
    wx.showActionSheet({
      itemList: ['修改昵称', '修改头像'],
      success: res => {
        if (res.tapIndex === 0) this.editNickname();
        else if (res.tapIndex === 1) this.editAvatar();
      },
    });
  },

  editNickname() {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入新昵称',
      content: this.data.user.nickname || '',
      success: async r => {
        if (!r.confirm) return;
        const nickname = (r.content || '').trim();
        if (!nickname) return ui.toast('昵称不能为空');
        if (nickname.length > 32) return ui.toast('昵称最多 32 个字符');

        const close = ui.loading('保存中');
        try {
          const user = await api.updateProfile(nickname, undefined);
          api.setUser(user);
          this.setData({ user });
          ui.success('已保存');
        } catch (e) {
          ui.error(e.message);
        } finally {
          close();
        }
      },
    });
  },

  editAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: async res => {
        const tempPath = res.tempFiles[0].tempFilePath;
        const close = ui.loading('上传中');
        try {
          const sign = await api.uploadSignature('jpg');
          await new Promise((resolve, reject) => {
            wx.request({
              url: sign.uploadUrl,
              method: 'PUT',
              header: {
                'Content-Type': sign.contentType,
                Authorization: sign.authorization,
              },
              data: wx.getFileSystemManager().readFileSync(tempPath),
              success: r => (r.statusCode < 300 ? resolve(r) : reject(new Error('上传失败'))),
              fail: reject,
            });
          });
          const user = await api.updateProfile(undefined, sign.url);
          api.setUser(user);
          this.setData({ user });
          ui.success('头像已更新');
        } catch (e) {
          ui.error(e.message || '上传失败，请先配置对象存储');
        } finally {
          close();
        }
      },
      fail: () => {},
    });
  },

  /* ---------------- 跳转 ---------------- */
  async onOpenMyJoined() {
    if (!(await this.ensureLogin())) return;
    wx.navigateTo({ url: '/pages/my-joined/my-joined' });
  },

  async onOpenMyHosted() {
    if (!(await this.ensureLogin())) return;
    wx.navigateTo({ url: '/pages/my-hosted/my-hosted' });
  },

  async onPublish() {
    if (!(await this.ensureLogin())) return;
    wx.navigateTo({ url: '/pages/publish/publish' });
  },

  async ensureLogin() {
    if (api.isLoggedIn()) return true;
    try {
      await api.ensureLogin();
      this.refreshState();
      return true;
    } catch (e) {
      ui.error(e.message || '登录失败');
      return false;
    }
  },

  onOpenFavs() {
    const favs = wx.getStorageSync(FAV_KEY) || [];
    if (!favs.length) {
      ui.toast('还没有收藏任何活动');
      return;
    }
    // 收藏的第一个活动直接打开，后续可做成独立列表页
    wx.navigateTo({ url: `/pages/detail/detail?id=${favs[0]}` });
  },

  onAbout() {
    wx.showModal({
      title: '关于趣聚',
      content: '趣聚 · 发现同城精彩活动\n\n任何人可以发起活动，任何人可以报名参加。\n\n版本 v1.0.0',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#07c160',
    });
  },
});
