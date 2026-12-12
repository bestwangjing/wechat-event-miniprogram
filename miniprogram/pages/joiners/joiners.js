const api = require('../../utils/request');
const fmt = require('../../utils/format');
const ui = require('../../utils/ui');

const PAGE_SIZE = 50;

Page({
  data: {
    id: '',
    event: null,
    items: [],
    total: 0,
    percent: 0,
    loading: true,
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      ui.error('缺少活动 ID');
      this.setData({ loading: false });
      return;
    }
    this.setData({ id });
    this.loadJoiners();
  },

  onPullDownRefresh() {
    this.loadJoiners().finally(() => wx.stopPullDownRefresh());
  },

  onShareAppMessage() {
    const ev = this.data.event;
    return {
      title: ev ? ev.title : '趣聚 · 发现同城活动',
      path: `/pages/detail/detail?id=${this.data.id}`,
    };
  },

  async loadJoiners() {
    this.setData({ loading: this.data.items.length === 0 });

    try {
      const res = await api.joiners(this.data.id, 1, PAGE_SIZE);
      const me = api.getUser();
      const myId = me ? me.id : '';

      const items = (res.items || []).map(u => ({
        ...u,
        isMe: u.id === myId,
        joinedAtText: fmt.fullTime(u.joinedAt),
      }));

      const capacity = res.event.capacity || 1;
      const total = res.total || 0;

      this.setData({
        event: res.event,
        items,
        total,
        percent: Math.min(100, Math.round((total / capacity) * 100)),
        loading: false,
      });

      wx.setNavigationBarTitle({
        title: `报名名单 (${total})`,
      });
    } catch (e) {
      this.setData({ loading: false });
      if (e.statusCode === 403) {
        ui.error('只有发起人可以查看报名名单');
        setTimeout(() => wx.navigateBack(), 1200);
      } else {
        ui.error(e.message || '加载失败');
      }
    }
  },

  onShare() {
    wx.showShareMenu({ withShareTicket: false });
    ui.toast('点击右上角「···」转发给朋友');
  },
});
