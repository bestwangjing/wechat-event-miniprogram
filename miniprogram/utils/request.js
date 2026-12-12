/**
 * 统一请求封装
 * - 自动附加 token
 * - 401 自动静默重登并重试一次
 * - 业务错误统一抛出，带 code
 */
const { baseUrl } = require('../config');

const TOKEN_KEY = 'quju_token';
const USER_KEY = 'quju_user';

let loggingIn = null; // 并发登录锁，避免同时发起多次 wx.login

/* ---------------- token / user 存储 ---------------- */
function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}
function setToken(token) {
  wx.setStorageSync(TOKEN_KEY, token || '');
}
function clearAuth() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(USER_KEY);
}
function getUser() {
  return wx.getStorageSync(USER_KEY) || null;
}
function setUser(user) {
  wx.setStorageSync(USER_KEY, user || null);
}
function isLoggedIn() {
  return !!getToken();
}

/* ---------------- 底层请求 ---------------- */
function rawRequest({ url, method = 'GET', data = {}, auth = true, timeout = 15000 }) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (auth && token) header.Authorization = `Bearer ${token}`;

    wx.request({
      url: baseUrl + url,
      method,
      data,
      header,
      timeout,
      success(res) {
        const body = res.data || {};
        // 成功：code === 0
        if (res.statusCode === 200 || res.statusCode === 201) {
          if (body.code === 0) {
            resolve(body.data);
          } else {
            const err = new Error(body.message || '请求失败');
            err.code = body.code;
            err.statusCode = res.statusCode;
            reject(err);
          }
          return;
        }
        const err = new Error(body.message || `请求失败(${res.statusCode})`);
        err.code = body.code || -1;
        err.statusCode = res.statusCode;
        reject(err);
      },
      fail(e) {
        const err = new Error('网络异常，请检查后端服务是否启动');
        err.code = -2;
        err.raw = e;
        reject(err);
      },
    });
  });
}

/* ---------------- 登录 ---------------- */
function wxLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success(r) {
        if (r.code) resolve(r.code);
        else reject(new Error('获取微信登录凭证失败'));
      },
      fail: reject,
    });
  });
}

/**
 * 登录：code 换 token
 * 本地 mock 后端时，可通过传入 mockCode 指定身份（如 seed_me）
 */
async function login(extra = {}) {
  if (loggingIn) return loggingIn;

  loggingIn = (async () => {
    const code = extra.mockCode || (await wxLoginCode());
    const data = await rawRequest({
      url: '/auth/login',
      method: 'POST',
      auth: false,
      data: {
        code,
        nickname: extra.nickname,
        avatar: extra.avatar,
      },
    });
    setToken(data.token);
    setUser(data.user);
    if (data.mock) {
      console.warn('[趣聚] 当前为 mock 登录模式，非真实微信身份');
    }
    return data;
  })();

  try {
    return await loggingIn;
  } finally {
    loggingIn = null;
  }
}

/** 确保已登录，未登录则登录；返回 user */
async function ensureLogin() {
  if (isLoggedIn() && getUser()) return getUser();
  const data = await login();
  return data.user;
}

/* ---------------- 带自动重登的请求 ---------------- */
async function request(options) {
  try {
    return await rawRequest(options);
  } catch (e) {
    // token 失效：清掉重登后重试一次
    if (e.statusCode === 401) {
      clearAuth();
      await login();
      return rawRequest(options);
    }
    throw e;
  }
}

/* ---------------- 业务接口 ---------------- */
const api = {
  // 鉴权
  login,
  ensureLogin,
  getToken,
  getUser,
  setUser,
  isLoggedIn,
  clearAuth,

  me() {
    return request({ url: '/auth/me' });
  },
  updateProfile(nickname, avatar) {
    return request({ url: '/auth/profile', method: 'PATCH', data: { nickname, avatar } });
  },
  myStats() {
    return request({ url: '/events/me/stats' });
  },

  // 活动
  listEvents(params = {}) {
    const q = Object.keys(params)
      .filter(k => params[k] !== undefined && params[k] !== '' && params[k] !== null)
      .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
      .join('&');
    return request({ url: `/events${q ? '?' + q : ''}`, auth: false });
  },
  getEvent(id) {
    return request({ url: `/events/${id}` });
  },
  createEvent(payload) {
    return request({ url: '/events', method: 'POST', data: payload });
  },
  updateEvent(id, payload) {
    return request({ url: `/events/${id}`, method: 'PATCH', data: payload });
  },
  cancelEvent(id) {
    return request({ url: `/events/${id}`, method: 'DELETE' });
  },

  // 报名
  join(id) {
    return request({ url: `/events/${id}/join`, method: 'POST' });
  },
  cancelJoin(id) {
    return request({ url: `/events/${id}/join`, method: 'DELETE' });
  },
  joiners(id, page = 1, pageSize = 50) {
    return request({ url: `/events/${id}/joiners?page=${page}&pageSize=${pageSize}` });
  },

  // 我的
  myEvents(type, page = 1, pageSize = 20) {
    return request({ url: `/events/me/events?type=${type}&page=${page}&pageSize=${pageSize}` });
  },

  // 上传
  uploadSignature(ext = 'jpg') {
    return request({ url: '/upload/signature', method: 'POST', data: { ext } });
  },
};

module.exports = api;
module.exports.request = request;
module.exports.rawRequest = rawRequest;
