const api = require('../../utils/request');
const { CATEGORIES, categoryName } = require('../../config');
const fmt = require('../../utils/format');
const ui = require('../../utils/ui');

const PAGE_SIZE = 10;

/** 后端活动对象 -> 视图对象 */
function decorate(ev) {
  const st = fmt.statusInfo(ev.status);
  return {
    ...ev,
    categoryName: categoryName(ev.category),
    statusText: st.text,
    statusCls: st.cls,
    timeText: fmt.timeWithWeek(ev.startTime),
    avatars: (ev.joiners || []).slice(0, 3).map(j => j.avatar).filter(Boolean),
  };
}

Page({
  data: {
    categories: [{ key: 'all', name: '全部' }].concat(CATEGORIES),
    category: 'all',
    keyword: '',
    list: [],
    page: 1,
    hasMore: true,
    loading: false,
    upcomingCount: 0,
  },

  onLoad() {
    this.loadList(true);
  },

  onShow() {
    // 从详情/发布页回来时刷新，保证报名人数与状态是最新的
    if (this._needRefresh) {
      this._needRefresh = false;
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

  /* ---------------- 数据加载 ---------------- */
  async loadList(reset) {
    if (this.data.loading) return;
    const page = reset ? 1 : this.data.page + 1;

    this.setData({ loading: true });

    try {
      const params = {
        page,
        pageSize: PAGE_SIZE,
        status: 'all',
      };
      if (this.data.category !== 'all') params.category = this.data.category;
      if (this.data.keyword.trim()) params.keyword = this.data.keyword.trim();

      const res = await api.listEvents(params);
      const items = (res.items || []).map(decorate);
      // 未结束的活动数，用于头图文案
      const upcoming = items.filter(i => i.status !== 'end' && i.status !== 'cancelled').length;

      this.setData({
        list: reset ? items : this.data.list.concat(items),
        page,
        hasMore: page * PAGE_SIZE < res.total,
        upcomingCount: reset
          ? upcoming
          : this.data.upcomingCount + upcoming,
        loading: false,
      });

      // 列表页回到前台时，若从详情页回来则刷新
      this._needRefresh = false;
    } catch (e) {
      this.setData({ loading: false });
      ui.error(e.message || '加载失败');
    }
  },

  /* ---------------- 交互 ---------------- */
  onSelectCategory(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.category) return;
    this.setData({ category: key, list: [] }, () => this.loadList(true));
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  onSearch() {
    this.setData({ list: [] }, () => this.loadList(true));
  },

  onClearKeyword() {
    this.setData({ keyword: '', list: [] }, () => this.loadList(true));
  },

  onReset() {
    this.setData({ category: 'all', keyword: '', list: [] }, () => this.loadList(true));
  },

  onOpenEvent(e) {
    const id = e.currentTarget.dataset.id;
    this._needRefresh = true;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  async onPublish() {
    try {
      await api.ensureLogin();
      wx.navigateTo({ url: '/pages/publish/publish' });
    } catch (err) {
      ui.error(err.message || '登录失败');
    }
  },

  /** 供详情页返回时调用 */
  refresh() {
    this.loadList(true);
  },
});
