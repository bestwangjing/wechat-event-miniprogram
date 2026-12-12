const api = require('../../utils/request');
const { CATEGORIES } = require('../../config');
const fmt = require('../../utils/format');
const ui = require('../../utils/ui');

/** 默认封面（上传失败时的兜底，用分类对应的图） */
const FALLBACK_COVERS = {
  sports: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=750&h=420&fit=crop',
  outdoor: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=750&h=420&fit=crop',
  study: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=750&h=420&fit=crop',
  game: 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=750&h=420&fit=crop',
  art: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=750&h=420&fit=crop',
  party: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=750&h=420&fit=crop',
  volunteer: 'https://images.unsplash.com/photo-1567095761054-7a02e69e5c43?w=750&h=420&fit=crop',
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${fmt.pad(d.getMonth() + 1)}-${fmt.pad(d.getDate())}`;
}

Page({
  data: {
    categories: CATEGORIES,
    form: {
      cover: '',
      title: '',
      category: 'outdoor',
      locationName: '',
      address: '',
      capacity: '',
      fee: '',
      description: '',
    },
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    todayDate: todayStr(),
    descLen: 0,
    submitting: false,
  },

  onLoad(options) {
    this.setData({});

    // 未登录先登录
    api.ensureLogin().catch(() => {
      ui.error('请先登录');
      setTimeout(() => wx.navigateBack(), 1200);
    });

    // 编辑模式
    if (options && options.id) {
      wx.setNavigationBarTitle({ title: '编辑活动' });
      this.editId = options.id;
      this.loadForEdit(options.id);
    }
  },

  async loadForEdit(id) {
    try {
      const ev = await api.getEvent(id);
      if (!ev.isHost) {
        ui.error('只有发起人可以编辑');
        setTimeout(() => wx.navigateBack(), 1200);
        return;
      }
      const s = fmt.toDate(ev.startTime);
      const e = fmt.toDate(ev.endTime);
      this.setData({
        form: {
          cover: ev.cover,
          title: ev.title,
          category: ev.category,
          locationName: ev.locationName,
          address: ev.address || '',
          capacity: String(ev.capacity),
          fee: ev.fee ? String(ev.fee) : '',
          description: ev.description,
        },
        startDate: s ? `${s.getFullYear()}-${fmt.pad(s.getMonth() + 1)}-${fmt.pad(s.getDate())}` : '',
        startTime: s ? `${fmt.pad(s.getHours())}:${fmt.pad(s.getMinutes())}` : '',
        endDate: e ? `${e.getFullYear()}-${fmt.pad(e.getMonth() + 1)}-${fmt.pad(e.getDate())}` : '',
        endTime: e ? `${fmt.pad(e.getHours())}:${fmt.pad(e.getMinutes())}` : '',
        descLen: (ev.description || '').length,
      });
    } catch (err) {
      ui.error(err.message);
    }
  },

  /* ---------------- 表单输入（统一入口，避免 model:value 的光标问题） ---------------- */
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (!field) return;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onDescInput(e) {
    const v = e.detail.value || '';
    this.setData({ 'form.description': v, descLen: v.length });
  },

  onSelectCategory(e) {
    this.setData({ 'form.category': e.currentTarget.dataset.key });
  },

  /* ---------------- 封面上传 ---------------- */
  async onChooseCover() {
    let media;
    try {
      media = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sizeType: ['compressed'],
      });
    } catch (e) {
      return; // 用户取消
    }

    const file = media && media.tempFiles && media.tempFiles[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      ui.error('图片不能超过 5MB');
      return;
    }

    const tempPath = file.tempFilePath;
    const close = ui.loading('上传中');
    try {
      const url = await this.uploadImage(tempPath);
      this.setData({ 'form.cover': url });
      ui.success('已上传');
    } catch (e) {
      // 未配置对象存储时降级：先用本地路径预览，提交时自动换分类默认封面
      console.warn('[封面上传] 失败，使用本地临时路径：', e.message);
      this.setData({ 'form.cover': tempPath });
      ui.toast('图床未配置，先用本地图片预览');
    } finally {
      close();
    }
  },

  /**
   * 上传图片
   * 服务端算好签名返回预签名地址，客户端直接把文件 PUT 上去，
   * 密钥不下发到小程序。
   */
  async uploadImage(filePath) {
    const ext = (filePath.split('.').pop() || 'jpg').toLowerCase().slice(0, 5);
    const sign = await api.uploadSignature(ext);
    const content = wx.getFileSystemManager().readFileSync(filePath);

    await new Promise((resolve, reject) => {
      wx.request({
        url: sign.uploadUrl,
        method: 'PUT',
        header: {
          'Content-Type': sign.contentType,
          Authorization: sign.authorization,
        },
        data: content,
        success: res => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(res);
          else reject(new Error(`上传失败(${res.statusCode})`));
        },
        fail: e => reject(new Error(e.errMsg || '上传失败')),
      });
    });

    return sign.url;
  },

  onPreviewCover() {
    if (!this.data.form.cover) return;
    wx.previewImage({ urls: [this.data.form.cover] });
  },

  onRemoveCover() {
    this.setData({ 'form.cover': '' });
  },

  /* ---------------- 时间与地点 ---------------- */
  onChooseLocation() {
    wx.chooseLocation({
      success: res => {
        this.setData({
          'form.locationName': res.name || res.address,
          'form.address': res.address || '',
        });
        this._lat = res.latitude;
        this._lng = res.longitude;
      },
      fail: e => {
        if (e.errMsg && e.errMsg.indexOf('cancel') < 0) {
          ui.toast('未获取位置权限，可手动输入地点');
        }
      },
    });
  },

  onStartDateChange(e) {
    this.setData({ startDate: e.detail.value });
  },
  onStartTimeChange(e) {
    this.setData({ startTime: e.detail.value });
  },
  onEndDateChange(e) {
    this.setData({ endDate: e.detail.value });
  },
  onEndTimeChange(e) {
    this.setData({ endTime: e.detail.value });
  },

  /* ---------------- 提交 ---------------- */
  async onSubmit() {
    if (this.data.submitting) return;

    const f = this.data.form;
    const { startDate, startTime, endDate, endTime } = this.data;

    if (!f.cover) return ui.toast('请上传活动封面');
    if (!f.title || f.title.trim().length < 2) return ui.toast('标题至少 2 个字');
    if (!f.locationName || !f.locationName.trim()) return ui.toast('请填写活动地点');
    if (!startDate || !startTime) return ui.toast('请选择开始时间');
    if (!f.description || !f.description.trim()) return ui.toast('请填写活动详情');

    const capacity = Number(f.capacity);
    if (!capacity || capacity < 1) return ui.toast('人数上限至少为 1');

    const startISO = this.toISO(startDate, startTime);
    if (!startISO) return ui.toast('开始时间格式不正确');
    if (new Date(startISO).getTime() < Date.now() - 60000) {
      return ui.toast('开始时间不能早于现在');
    }

    let endISO = '';
    if (endDate && endTime) {
      endISO = this.toISO(endDate, endTime);
      if (endISO && new Date(endISO).getTime() <= new Date(startISO).getTime()) {
        return ui.toast('结束时间必须晚于开始时间');
      }
    }

    const fee = Math.max(0, Math.round(Number(f.fee) || 0));

    // 封面不是 http(s) 开头（本地临时文件）时，用分类默认封面
    let cover = f.cover;
    if (!/^https?:\/\//.test(cover)) {
      cover = FALLBACK_COVERS[f.category] || FALLBACK_COVERS.outdoor;
    }

    const payload = {
      title: f.title.trim(),
      cover,
      category: f.category,
      locationName: f.locationName.trim(),
      address: (f.address || '').trim(),
      startTime: startISO,
      capacity,
      fee,
      description: f.description.trim(),
    };
    if (endISO) payload.endTime = endISO;
    if (this._lat && this._lng) {
      payload.latitude = this._lat;
      payload.longitude = this._lng;
    }

    this.setData({ submitting: true });
    try {
      const ev = this.editId
        ? await api.updateEvent(this.editId, payload)
        : await api.createEvent(payload);

      ui.success(this.editId ? '已保存' : '发布成功');

      // 通知列表页刷新
      getCurrentPages().forEach(p => {
        if (p && typeof p.refresh === 'function') p.refresh();
      });

      setTimeout(() => {
        if (this.editId) {
          wx.navigateBack();
        } else {
          wx.redirectTo({ url: `/pages/detail/detail?id=${ev.id}` });
        }
      }, 800);
    } catch (e) {
      ui.error(e.message || '发布失败');
    } finally {
      this.setData({ submitting: false });
    }
  },

  /** 'YYYY-MM-DD' + 'HH:mm' -> ISO 字符串 */
  toISO(dateStr, timeStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const date = new Date(y, m - 1, d, hh, mm, 0, 0);
    if (isNaN(date.getTime())) return '';
    return date.toISOString();
  },
});
