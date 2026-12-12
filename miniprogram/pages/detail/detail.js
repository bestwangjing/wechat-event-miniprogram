const api = require('../../utils/request');
const { categoryName } = require('../../config');
const fmt = require('../../utils/format');
const ui = require('../../utils/ui');

const FAV_KEY = 'quju_favs';

function decorate(ev) {
  const st = fmt.statusInfo(ev.status);
  const remain = ev.remaining;
  let remainText;
  if (ev.status === 'end') remainText = '活动已结束';
  else if (ev.status === 'cancelled') remainText = '活动已被发起人取消';
  else if (remain > 0) remainText = `还剩 ${remain} 个名额`;
  else remainText = '名额已满';

  // 时间区间：12月14日 05:30 - 11:30
  const s = fmt.toDate(ev.startTime);
  const e = fmt.toDate(ev.endTime);
  let timeRange = fmt.timeWithWeek(ev.startTime);
  if (s && e) {
    const sameDay = s.toDateString() === e.toDateString();
    timeRange = sameDay
      ? `${fmt.timeWithWeek(ev.startTime)} - ${fmt.pad(e.getHours())}:${fmt.pad(e.getMinutes())}`
      : `${fmt.timeWithWeek(ev.startTime)} - ${fmt.timeWithWeek(ev.endTime)}`;
  }

  return {
    ...ev,
    categoryName: categoryName(ev.category),
    statusText: st.text,
    statusCls: st.cls,
    timeRange,
    startFull: fmt.fullTime(ev.startTime),
    remainText,
    feeText: fmt.feeText(ev.fee),
  };
}

Page({
  data: {
    id: '',
    event: null,
    isHost: false,
    faved: false,
    loading: true,
    submitting: false,
    loadError: '',
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      this.setData({ loading: false, loadError: '缺少活动 ID' });
      return;
    }
    this.setData({ id, faved: this.isFaved(id) });
    this.loadEvent();
  },

  onShow() {
    // 从名单页/发布页返回后刷新，避免报名人数过期
    if (this.data.event && this._needRefresh) {
      this._needRefresh = false;
      this.loadEvent();
    }
  },

  onShareAppMessage() {
    const ev = this.data.event;
    return {
      title: ev ? ev.title : '趣聚 · 发现同城活动',
      path: `/pages/detail/detail?id=${this.data.id}`,
      imageUrl: ev ? ev.cover : '',
    };
  },

  /* ---------------- 数据 ---------------- */
  async loadEvent() {
    this.setData({ loading: !this.data.event });

    try {
      const res = await api.getEvent(this.data.id);
      console.log('[详情] 加载成功', res.id, res.status, res.myStatus);
      this.setData({
        event: decorate(res),
        isHost: !!res.isHost,
        loading: false,
        loadError: '',
      });
    } catch (e) {
      this.setData({
        loading: false,
        loadError: e.message || '加载失败',
      });
    }
  },

  /* ---------------- 报名 ---------------- */
  async onJoin() {
    if (this.data.submitting) return;

    // 先确保登录
    try {
      await api.ensureLogin();
    } catch (e) {
      ui.error(e.message || '登录失败');
      return;
    }

    this.setData({ submitting: true });
    try {
      await api.join(this.data.id);
      ui.success('报名成功');
      await this.loadEvent();
      this._notifyListRefresh();
    } catch (e) {
      ui.error(e.message || '报名失败');
      // 报名失败多半是名额被抢或状态变化，刷新一下让 UI 对齐
      if (e.code === 2002 || e.code === 2003 || e.code === 2005) {
        this.loadEvent();
      }
    } finally {
      this.setData({ submitting: false });
    }
  },

  async onCancelJoin() {
    if (this.data.submitting) return;

    const ok = await ui.confirm('取消后名额将释放给其他人，确定取消报名吗？', '取消报名', '确定取消');
    if (!ok) return;

    this.setData({ submitting: true });
    try {
      await api.cancelJoin(this.data.id);
      ui.toast('已取消报名');
      await this.loadEvent();
      this._notifyListRefresh();
    } catch (e) {
      ui.error(e.message || '取消失败');
      this.loadEvent();
    } finally {
      this.setData({ submitting: false });
    }
  },

  _notifyListRefresh() {
    const pages = getCurrentPages();
    const prev = pages[pages.length - 2];
    if (prev && typeof prev.refresh === 'function') prev.refresh();
  },

  /* ---------------- 其他 ---------------- */
  onViewJoiners() {
    this._needRefresh = true;
    wx.navigateTo({ url: `/pages/joiners/joiners?id=${this.data.id}` });
  },

  onOpenLocation() {
    const ev = this.data.event;
    if (!ev) return;
    if (ev.latitude && ev.longitude) {
      wx.openLocation({
        latitude: Number(ev.latitude),
        longitude: Number(ev.longitude),
        name: ev.locationName,
        address: ev.address,
        scale: 16,
      });
    } else if (ev.address) {
      // 没有坐标，复制地址
      wx.setClipboardData({
        data: `${ev.locationName} ${ev.address}`,
        success: () => ui.toast('地址已复制'),
      });
    } else {
      ui.toast('暂无位置信息');
    }
  },

  onContactHost() {
    const ev = this.data.event;
    if (!ev) return;
    wx.showModal({
      title: '联系发起人',
      content: '小程序暂不支持站内聊天，建议在活动说明里约定联系方式。是否需要复制活动信息？',
      confirmText: '复制',
      success: r => {
        if (r.confirm) {
          wx.setClipboardData({
            data: `${ev.title}\n${ev.timeRange}\n${ev.locationName}\n发起人：${ev.host.nickname}`,
          });
        }
      },
    });
  },

  isFaved(id) {
    const favs = wx.getStorageSync(FAV_KEY) || [];
    return favs.indexOf(id) >= 0;
  },

  onFav() {
    const id = this.data.id;
    let favs = wx.getStorageSync(FAV_KEY) || [];
    const has = favs.indexOf(id) >= 0;
    if (has) {
      favs = favs.filter(x => x !== id);
      ui.toast('已取消收藏');
    } else {
      favs.unshift(id);
      favs = favs.slice(0, 100);
      ui.toast('已收藏');
    }
    wx.setStorageSync(FAV_KEY, favs);
    this.setData({ faved: !has });
  },

  onGoBack() {
    wx.navigateBack({
      fail: () => wx.switchTab({ url: '/pages/index/index' }),
    });
  },
});
