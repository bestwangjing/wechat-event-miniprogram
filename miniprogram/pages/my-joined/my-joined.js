const api = require('../../utils/request');
const { categoryName } = require('../../config');
const fmt = require('../../utils/format');
const ui = require('../../utils/ui');

const PAGE_SIZE = 20;

function decorate(ev) {
  const st = fmt.statusInfo(ev.status);
  return {
    ...ev,
    categoryName: categoryName(ev.category),
    statusText: st.text,
    statusCls: st.cls,
    timeText: fmt.timeWithWeek(ev.startTime),
  };
}

Page({
  data: {
    list: [],
    page: 1,
    hasMore: true,
    loading: false,
  },

  onLoad() {
    this.loadList(true);
  },

  onShow() {
    if (this._dirty) {
      this._dirty = false;
      this.loadList(true);
    }
  },

  onPullDownRefresh() {
    this.loadList(true).finally(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (!this.data.hasMore || this.data.loading) return;
    this.loadList(false);
  },

  async loadList(reset) {
    if (this.data.loading) return;
    const page = reset ? 1 : this.data.page + 1;
    this.setData({ loading: true });

    try {
      const res = await api.myEvents('joined', page, PAGE_SIZE);
      const items = (res.items || []).map(decorate);
      this.setData({
        list: reset ? items : this.data.list.concat(items),
        page,
        hasMore: page * PAGE_SIZE < res.total,
        loading: false,
      });
    } catch (e) {
      this.setData({ loading: false });
      ui.error(e.message || '加载失败');
    }
  },

  onOpenEvent(e) {
    this._dirty = true;
    wx.navigateTo({ url: `/pages/detail/detail?id=${e.currentTarget.dataset.id}` });
  },

  async onCancel(e) {
    const id = e.currentTarget.dataset.id;
    const ok = await ui.confirm('取消后名额将释放给其他人，确定取消报名吗？', '取消报名', '确定取消');
    if (!ok) return;

    const close = ui.loading('处理中');
    try {
      await api.cancelJoin(id);
      ui.toast('已取消报名');
      this.loadList(true);
    } catch (err) {
      ui.error(err.message || '取消失败');
    } finally {
      close();
    }
  },

  onGoHome() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});
