/* ============================================================
   趣聚 · 微信小程序高保真原型  ——  交互逻辑
   纯前端 Mock，无依赖。所有数据存于内存，刷新重置。
   ============================================================ */

/* ---------- 头像生成（用 SVG data-uri 避免外链依赖） ---------- */
function avatar(seed, bg) {
  const colors = ['#07c160', '#4a90d9', '#f5a623', '#e8556d', '#7b68ee', '#20b2aa', '#ff7f50', '#9c88ff'];
  const c = bg || colors[seed % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
    <rect width="100" height="100" fill="${c}"/>
    <circle cx="50" cy="38" r="17" fill="rgba(255,255,255,.9)"/>
    <ellipse cx="50" cy="92" rx="30" ry="26" fill="rgba(255,255,255,.9)"/>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/* ---------- 活动封面（渐变占位图） ---------- */
const coverCache = {};
function cover(id, a, b, emoji) {
  if (coverCache[id]) return coverCache[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${a}"/><stop offset="100%" stop-color="${b}"/>
    </linearGradient></defs>
    <rect width="600" height="360" fill="url(#g)"/>
    <circle cx="500" cy="60" r="130" fill="rgba(255,255,255,.10)"/>
    <circle cx="80" cy="320" r="100" fill="rgba(255,255,255,.08)"/>
    <text x="300" y="215" font-size="120" text-anchor="middle" opacity=".9">${emoji}</text>
  </svg>`;
  coverCache[id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return coverCache[id];
}

/* ---------- 分类 ---------- */
const CATEGORIES = [
  { key: 'all', name: '全部' },
  { key: 'sports', name: '运动健身' },
  { key: 'outdoor', name: '户外旅行' },
  { key: 'study', name: '学习成长' },
  { key: 'game', name: '桌游娱乐' },
  { key: 'art', name: '文艺手工' },
  { key: 'party', name: '聚会社交' },
  { key: 'volunteer', name: '公益志愿' },
];
const catName = k => (CATEGORIES.find(c => c.key === k) || {}).name || k;

/* ---------- 假数据 ---------- */
const USERS = {
  me: { id: 'u_me', nickname: '林小野', avatar: avatar(0, '#07c160') },
  hosts: [
    { id: 'u_101', nickname: '周末骑行club', avatar: avatar(1, '#4a90d9') },
    { id: 'u_102', nickname: '阿May', avatar: avatar(2, '#f5a623') },
    { id: 'u_103', nickname: '城市读书会', avatar: avatar(3, '#7b68ee') },
    { id: 'u_104', nickname: '老陈', avatar: avatar(4, '#20b2aa') },
    { id: 'u_105', nickname: '手作小讲堂', avatar: avatar(5, '#e8556d') },
  ],
  others: [
    { id: 'u_201', nickname: '陈默', avatar: avatar(6) },
    { id: 'u_202', nickname: '苏晴', avatar: avatar(7) },
    { id: 'u_203', nickname: '王浩', avatar: avatar(8, '#4a90d9') },
    { id: 'u_204', nickname: '李念', avatar: avatar(9, '#f5a623') },
    { id: 'u_205', nickname: '周舟', avatar: avatar(10, '#e8556d') },
    { id: 'u_206', nickname: '方糖', avatar: avatar(11, '#7b68ee') },
  ],
};

let seq = 1000;
const now = Date.now();
const H = 3600_000, D = 24 * H;
const fmt = ts => {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const fmtShort = ts => {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}月${p(d.getDate())}日 ${p(d.getHours())}:${p(d.getMinutes())}`;
};

let EVENTS = [
  {
    id: 'e1', title: '梧桐山日出徒步 · 周末轻装登顶',
    cover: cover('c1', '#2e7d32', '#81c784', '⛰️'),
    category: 'outdoor',
    location: '深圳 · 梧桐山北门集合', address: '罗湖区梧桐山北大门停车场',
    startTime: now + 2 * D + 5 * H, endTime: now + 2 * D + 11 * H,
    capacity: 20, fee: 0,
    host: USERS.hosts[0],
    desc: '周六清晨出发，走经典北门—大梧桐顶线路，全程约 5 小时，路上看日出、拍云海。\n\n【强度】中等，需一定体力\n【装备】登山鞋、1.5L 水、头灯、保暖外套\n【费用】AA 制，交通自理\n\n温馨提示：山顶风大，记得带件防风衣。下雨自动取消，会在群里通知。',
    joiners: [
      { user: USERS.others[0], time: now - 1.2 * D },
      { user: USERS.others[1], time: now - 1.1 * D },
      { user: USERS.others[2], time: now - 0.9 * D },
      { user: USERS.others[3], time: now - 0.8 * D },
      { user: USERS.others[4], time: now - 0.5 * D },
      { user: USERS.others[5], time: now - 0.3 * D },
    ],
    createdAt: now - 3 * D,
  },
  {
    id: 'e2', title: '城市读书会 | 《置身事内》共读第 6 期',
    cover: cover('c2', '#3949ab', '#7986cb', '📖'),
    category: 'study',
    location: '深圳 · 南山区 · 万象天地言几又', address: '南山区深南大道 9668 号 L3',
    startTime: now + 4 * D + 3 * H, endTime: now + 4 * D + 6 * H,
    capacity: 12, fee: 39,
    host: USERS.hosts[2],
    desc: '本期共读《置身事内》第五、六章，讨论地方政府的土地财政逻辑。\n\n【流程】\n19:00-19:30 自由交流\n19:30-20:30 领读 + 讨论\n20:30-21:00 自由分享与选书\n\n【费用】39 元，含场地和饮品一杯\n\n提前读完章节参加体验更好，没读完也欢迎来听。',
    joiners: [
      { user: USERS.others[1], time: now - 2.5 * D },
      { user: USERS.others[3], time: now - 2 * D },
      { user: USERS.others[5], time: now - 1.5 * D },
    ],
    createdAt: now - 5 * D,
  },
  {
    id: 'e3', title: '周三晚 · 羽毛球双打约球（中级场）',
    cover: cover('c3', '#00897b', '#4db6ac', '🏸'),
    category: 'sports',
    location: '深圳 · 福田体育公园羽毛球馆 3 号场', address: '福田区笋岗西路',
    startTime: now + 1 * D + 2 * H, endTime: now + 1 * D + 4 * H,
    capacity: 8, fee: 45,
    host: USERS.hosts[3],
    desc: '固定周三晚约球，中级双打，需要有基本球感和跑位意识。\n\n场地费 180 / 4 小时，按人头均摊，现场转账。\n用球统一提供，球拍自带。\n\n人数不满 6 人自动取消。',
    joiners: [
      { user: USERS.others[0], time: now - 3 * H },
      { user: USERS.others[2], time: now - 2 * H },
      { user: USERS.others[4], time: now - 1 * H },
    ],
    createdAt: now - 2 * D,
  },
  {
    id: 'e4', title: '零基础陶艺体验 | 手捏一只马克杯',
    cover: cover('c4', '#8d6e63', '#d7ccc8', '🏺'),
    category: 'art',
    location: '深圳 · 华侨城创意园 手作小讲堂', address: '南山区恩平街 5 号 A2-102',
    startTime: now + 3 * D + 4 * H, endTime: now + 3 * D + 7 * H,
    capacity: 10, fee: 128,
    host: USERS.hosts[4],
    desc: '3 小时手捏一只专属马克杯，从揉泥到成型全部自己动手。\n\n【含】陶泥、工具、烧制、上釉（作品两周后可取或邮寄）\n【适合】零基础，老师全程带\n\n穿不怕脏的衣服来就行，围裙我们会提供。',
    joiners: [
      { user: USERS.others[1], time: now - 4 * H },
      { user: USERS.others[5], time: now - 2 * H },
    ],
    createdAt: now - 1 * D,
  },
  {
    id: 'e5', title: '周末桌游局 · 狼人杀 + 阿瓦隆',
    cover: cover('c5', '#6a1b9a', '#ba68c8', '🎲'),
    category: 'game',
    location: '广州 · 天河区 谜之屋桌游吧', address: '天河路 208 号 5 楼',
    startTime: now - 1 * D, endTime: now - 1 * D + 4 * H,
    capacity: 16, fee: 68,
    host: USERS.hosts[1],
    desc: '老玩家局，会带新人。狼人杀打到 12 点，之后可续摊。\n\n已解散活动，仅用于展示「已结束」状态样式。',
    joiners: [
      { user: USERS.others[0], time: now - 6 * D },
      { user: USERS.others[2], time: now - 6 * D },
    ],
    createdAt: now - 9 * D,
  },
  {
    id: 'e6', title: '海珠湖净滩捡跑 · 公益第 3 期',
    cover: cover('c6', '#0277bd', '#4fc3f7', '🌊'),
    category: 'volunteer',
    location: '广州 · 海珠湖公园南门', address: '海珠区新滘中路 168 号',
    startTime: now + 5 * D + 1 * H, endTime: now + 5 * D + 4 * H,
    capacity: 30, fee: 0,
    host: USERS.hosts[0],
    desc: '捡跑 + 净滩，沿湖 5 公里清理垃圾，同时完成一次轻松跑。\n\n提供：手套、垃圾袋、饮用水\n累计志愿时长 3 小时，可开具证明\n\n欢迎带小朋友一起参加（需家长陪同）。',
    joiners: [
      { user: USERS.others[3], time: now - 1 * D },
      { user: USERS.others[4], time: now - 1 * D },
      { user: USERS.others[5], time: now - 12 * H },
    ],
    createdAt: now - 2 * D,
  },
];

/* ---------- 全局状态 ---------- */
const state = {
  loggedIn: false,
  user: null,
  role: 'guest',       // guest | user | host
  tab: 'home',
  category: 'all',
  keyword: '',
  history: [],
  page: 'home',
  lastEventId: null,
  size: 0,
};

const $ = s => document.querySelector(s);
const screen = $('#screen');

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, ms = 1600) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- 状态计算 ---------- */
function statusOf(ev) {
  const t = Date.now();
  if (t > ev.endTime) return { key: 'end', text: '已结束', cls: 'st-end' };
  if (ev.joiners.length >= ev.capacity) return { key: 'full', text: '已满员', cls: 'st-full' };
  return { key: 'open', text: '报名中', cls: 'st-open' };
}
const isJoined = ev => state.loggedIn && ev.joiners.some(j => j.user.id === state.user.id);
const isHost = ev => state.loggedIn && ev.host.id === state.user.id;
function joinedCount() {
  return EVENTS.filter(e => isJoined(e) && Date.now() <= e.endTime).length;
}
function hostedCount() {
  return EVENTS.filter(e => isHost(e)).length;
}
function getEvent(id) {
  return EVENTS.find(e => e.id === id);
}

/* ---------- 路由 ---------- */
const NAV = {
  home:          { title: '趣聚', back: false, tab: true },
  detail:        { title: '活动详情', back: true, tab: false },
  publish:       { title: '发布活动', back: true, tab: false },
  mine:          { title: '我的', back: false, tab: true },
  myJoined:      { title: '我的报名', back: true, tab: false },
  myHosted:      { title: '我发布的活动', back: true, tab: false },
  joiners:       { title: '报名名单', back: true, tab: false },
  login:         { title: '登录', back: true, tab: false },
};

function go(page, params = {}, push = true) {
  if (push && state.page !== page) state.history.push({ page: state.page, id: state.lastEventId });
  state.page = page;
  if (params.id) state.lastEventId = params.id;
  // 登录保护
  if ((page === 'myJoined' || page === 'myHosted' || page === 'publish') && !state.loggedIn) {
    state.page = 'login';
  }
  render();
  screen.scrollTop = 0;
}

function back() {
  const prev = state.history.pop();
  if (prev) {
    state.page = prev.page;
    if (prev.id) state.lastEventId = prev.id;
    render();
    screen.scrollTop = 0;
  } else {
    go('home', {}, false);
  }
}

/* ---------- 渲染主流程 ---------- */
function render() {
  const cfg = NAV[state.page] || NAV.home;

  // 导航栏
  $('#navTitle').textContent = state.page === 'detail' ? '活动详情' : cfg.title;
  $('#navBack').classList.toggle('show', cfg.back);
  $('#navbar').classList.toggle('solid', state.page !== 'detail' && state.page !== 'home');
  $('#tabbar').classList.toggle('hide', !cfg.tab);
  $('#navbar').style.opacity = 1;

  // TabBar 高亮
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.toggle('active', (t.dataset.tab === 'home' && state.page === 'home') ||
      (t.dataset.tab === 'mine' && (state.page === 'mine')));
  });

  // 侧栏导航高亮
  document.querySelectorAll('.navitem').forEach(n => {
    n.classList.toggle('on', n.dataset.page === state.page);
  });

  const views = {
    home: viewHome, detail: viewDetail, publish: viewPublish,
    mine: viewMine, myJoined: viewMyJoined, myHosted: viewMyHosted,
    joiners: viewJoiners, login: viewLogin,
  };
  screen.innerHTML = `<div class="fade">${(views[state.page] || viewHome)()}</div>`;
  bindScreen();
  updateStateHint();
}

function updateStateHint() {
  const roleTxt = { guest: '未登录游客', user: '普通用户', host: '活动发布者' }[state.role];
  let extra = '';
  if (!state.loggedIn) extra = ' · 可浏览活动，报名需先登录';
  else if (state.role === 'host') extra = ` · 已发布 ${hostedCount()} 个活动`;
  else extra = ` · 已报名 ${joinedCount()} 个活动`;
  $('#stateHint').textContent = `当前：${roleTxt}${extra}`;
}

/* ============================================================
   页面：首页
   ============================================================ */
function viewHome() {
  let list = EVENTS.slice().sort((a, b) => a.startTime - b.startTime);
  if (state.category !== 'all') list = list.filter(e => e.category === state.category);
  if (state.keyword.trim()) {
    const k = state.keyword.trim();
    list = list.filter(e => e.title.includes(k) || e.location.includes(k) || e.desc.includes(k));
  }
  const upcoming = list.filter(e => Date.now() <= e.endTime);
  const past = list.filter(e => Date.now() > e.endTime);

  return `
  <div class="search-bar">
    <div class="search-inner">
      <span>🔍</span>
      <input id="searchInput" placeholder="搜索活动、地点或关键词" value="${state.keyword}" />
    </div>
  </div>
  <div class="cat-scroll">
    ${CATEGORIES.map(c => `<div class="chip ${state.category === c.key ? 'on' : ''}" data-cat="${c.key}">${c.name}</div>`).join('')}
  </div>

  <div class="banner">
    <div>
      <h2>发现同城的精彩</h2>
      <p>${upcoming.length} 个活动正在报名中 · 一起去玩吧</p>
    </div>
  </div>

  <div class="px" style="padding-bottom:20px">
    ${upcoming.length === 0 ? `
      <div class="empty">
        <div class="empty-ico">🗓</div>
        <div class="empty-txt">没有找到符合条件的活动<br/>换个分类或关键词试试</div>
      </div>` : upcoming.map(evCard).join('')}

    ${past.length > 0 && !state.keyword ? `
      <div class="sec-title" style="margin-top:24px">
        <span style="color:#bbb;font-size:13px;font-weight:500">已结束的活动</span>
      </div>
      ${past.map(evCard).join('')}
    ` : ''}
  </div>`;
}

function evCard(ev) {
  const st = statusOf(ev);
  const showAvatars = ev.joiners.slice(0, 3);
  const more = ev.joiners.length - showAvatars.length;
  return `
  <div class="ev-card" data-open="${ev.id}">
    <div class="ev-cover">
      <img src="${ev.cover}" alt="" />
      <span class="ev-tag">${catName(ev.category)}</span>
      <span class="ev-status ${st.cls}">${st.text}</span>
    </div>
    <div class="ev-body">
      <div class="ev-title">${ev.title}</div>
      <div class="ev-meta">
        <div class="ev-meta-row"><span>🕐</span><span>${fmtShort(ev.startTime)}</span></div>
        <div class="ev-meta-row"><span>📍</span><span>${ev.location}</span></div>
      </div>
      <div class="ev-foot">
        <div class="ev-host">
          <img class="ava" src="${ev.host.avatar}" alt="" />
          <span>${ev.host.nickname}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          ${showAvatars.length ? `<div class="ava-row">
            ${showAvatars.map(j => `<img src="${j.user.avatar}" alt="" />`).join('')}
            ${more > 0 ? `<div class="ava-more">+${more}</div>` : ''}
          </div>` : ''}
          <span class="ev-count">${ev.joiners.length}/${ev.capacity}</span>
        </div>
      </div>
    </div>
  </div>`;
}

/* ============================================================
   页面：活动详情
   ============================================================ */
function viewDetail() {
  const ev = getEvent(state.lastEventId);
  if (!ev) return `<div class="empty"><div class="empty-txt">活动不存在</div></div>`;
  const st = statusOf(ev);
  const joined = isJoined(ev);
  const host = isHost(ev);
  const remain = ev.capacity - ev.joiners.length;

  let btnHtml = '';
  if (host) {
    btnHtml = `<button class="btn btn-ghost" id="btnManage">管理活动（${ev.joiners.length} 人已报名）</button>`;
  } else if (st.key === 'end') {
    btnHtml = `<button class="btn btn-ghost" disabled>活动已结束</button>`;
  } else if (st.key === 'full' && !joined) {
    btnHtml = `<button class="btn btn-ghost" disabled>名额已满</button>`;
  } else if (joined) {
    btnHtml = `<button class="btn btn-danger" id="btnCancel">取消报名</button>`;
  } else {
    btnHtml = `<button class="btn btn-primary" id="btnJoin">立即报名</button>`;
  }

  return `
  <div style="padding-bottom:96px">
    <div class="detail-hero">
      <img src="${ev.cover}" alt="" />
      <div class="hero-mask"></div>
      <div style="position:absolute;bottom:26px;left:16px;display:flex;gap:6px">
        <span class="ev-tag" style="position:static">${catName(ev.category)}</span>
        <span class="ev-status ${st.cls}" style="position:static">${st.text}</span>
      </div>
    </div>

    <div class="detail-body">
      <h1 class="detail-title">${ev.title}</h1>

      <div class="info-line">
        <div class="info-ico">🕐</div>
        <div class="info-txt">${fmt(ev.startTime)} 起<small>结束时间 ${fmt(ev.endTime)}</small></div>
      </div>
      <div class="info-line">
        <div class="info-ico">📍</div>
        <div class="info-txt">${ev.location}<small>${ev.address}</small></div>
      </div>
      <div class="info-line">
        <div class="info-ico">👥</div>
        <div class="info-txt">
          限 ${ev.capacity} 人 · 已报名 ${ev.joiners.length} 人
          <small>${remain > 0 ? `还剩 ${remain} 个名额` : '名额已满'}</small>
        </div>
      </div>
      <div class="info-line">
        <div class="info-ico">💰</div>
        <div class="info-txt">${ev.fee > 0 ? `¥ ${ev.fee} / 人` : '免费参加'}<small>${ev.fee > 0 ? '费用由发起人现场收取' : '不收任何费用'}</small></div>
      </div>

      <div class="divider"></div>

      <h2 class="sect-h">活动详情</h2>
      <div class="desc">${ev.desc}</div>

      <div class="divider"></div>

      <h2 class="sect-h">发起人</h2>
      <div class="host-box">
        <img src="${ev.host.avatar}" alt="" />
        <div style="flex:1">
          <div class="host-name">${ev.host.nickname}</div>
          <div class="host-sub">已发起 ${EVENTS.filter(e => e.host.id === ev.host.id).length} 个活动</div>
        </div>
        <button class="btn btn-outline btn-sm">联系</button>
      </div>

      <div class="divider"></div>

      <h2 class="sect-h" style="display:flex;justify-content:space-between;align-items:center">
        <span>参与者 ${ev.joiners.length} 人</span>
        ${ev.joiners.length > 0 ? `<span style="font-size:12px;color:#576b95;font-weight:400;cursor:pointer" id="seeAll">查看全部 ›</span>` : ''}
      </h2>
      ${ev.joiners.length === 0
        ? `<div style="font-size:13px;color:#999;padding:6px 0 10px">还没有人报名，来当第一个吧</div>`
        : `<div style="display:flex;gap:0 6px;flex-wrap:wrap;padding-top:4px">
            ${ev.joiners.map(j => `
              <div style="display:flex;flex-direction:column;align-items:center;gap:5px;width:52px;margin-bottom:8px">
                <img src="${j.user.avatar}" style="width:40px;height:40px;border-radius:50%" alt=""/>
                <span style="font-size:10.5px;color:#888;max-width:52px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${j.user.nickname}</span>
              </div>`).join('')}
          </div>`}
    </div>
  </div>

  <div class="bottom-bar">
    ${state.loggedIn && !host ? `<button class="btn btn-ghost" style="flex:0 0 56px;font-size:19px" onclick="toast('已添加到我的收藏')">☆</button>` : ''}
    ${btnHtml}
  </div>`;
}

/* ============================================================
   页面：发布活动
   ============================================================ */
const draft = {
  cover: null, title: '', category: 'outdoor', location: '',
  startTime: '', endTime: '', capacity: '', fee: '', desc: '',
};

function viewPublish() {
  return `
  <div class="px" style="padding-top:14px;padding-bottom:110px">
    <div class="form-group">
      <div class="form-row" style="min-height:auto;padding:14px">
        <div style="width:100%">
          <div class="form-label" style="margin-bottom:10px">活动封面<span class="req">*</span></div>
          <div class="uploader">
            ${draft.cover
              ? `<div class="up-item"><img src="${draft.cover}" alt=""/><div class="up-del" id="delCover">✕</div></div>`
              : ''}
            <div class="up-add" id="addCover"><span>+</span><span>上传图片</span></div>
          </div>
          <div style="font-size:11px;color:#b0b6bf;margin-top:8px">建议尺寸 750×420，不超过 5MB</div>
        </div>
      </div>
    </div>

    <div class="form-group">
      <div class="form-row">
        <div class="form-label">标题<span class="req">*</span></div>
        <input class="form-input" id="fTitle" placeholder="一句话说清这是什么活动" value="${draft.title}" maxlength="40" />
      </div>
      <div class="form-row form-col">
        <div class="form-label">分类<span class="req">*</span></div>
        <div class="chips" id="catChips">
          ${CATEGORIES.filter(c => c.key !== 'all').map(c =>
            `<div class="chip ${draft.category === c.key ? 'on' : ''}" data-pcat="${c.key}">${c.name}</div>`).join('')}
        </div>
      </div>
    </div>

    <div class="form-group">
      <div class="form-row">
        <div class="form-label">地点<span class="req">*</span></div>
        <input class="form-input" id="fLocation" placeholder="点击选择地点或直接输入" value="${draft.location}" />
        <span class="form-arrow">›</span>
      </div>
      <div class="form-row">
        <div class="form-label">开始时间<span class="req">*</span></div>
        <input class="form-input" id="fStart" type="datetime-local" value="${draft.startTime}" />
      </div>
      <div class="form-row">
        <div class="form-label">结束时间</div>
        <input class="form-input" id="fEnd" type="datetime-local" value="${draft.endTime}" />
      </div>
    </div>

    <div class="form-group">
      <div class="form-row">
        <div class="form-label">人数上限<span class="req">*</span></div>
        <input class="form-input" id="fCap" type="number" placeholder="如 20" value="${draft.capacity}" />
        <span style="font-size:13px;color:#999">人</span>
      </div>
      <div class="form-row">
        <div class="form-label">人均费用</div>
        <input class="form-input" id="fFee" type="number" placeholder="0 表示免费" value="${draft.fee}" />
        <span style="font-size:13px;color:#999">元</span>
      </div>
    </div>

    <div class="form-group">
      <div class="form-row form-col">
        <div class="form-label">活动详情<span class="req">*</span></div>
        <textarea class="form-textarea" id="fDesc" maxlength="800"
          placeholder="介绍活动流程、集合方式、注意事项、需要带什么…">${draft.desc}</textarea>
        <div style="text-align:right;font-size:11px;color:#c0c4cc" id="descCount">0 / 800</div>
      </div>
    </div>
  </div>

  <div class="bottom-bar">
    <button class="btn btn-primary" id="btnPublish">发布活动</button>
  </div>`;
}

/* ============================================================
   页面：我的
   ============================================================ */
function viewMine() {
  if (!state.loggedIn) {
    return `
    <div class="profile-hd" style="background:linear-gradient(135deg,#8a94a6,#6b7684)">
      <div class="profile-row">
        <img src="${avatar(99, '#9aa4b2')}" alt="" />
        <div>
          <div class="profile-name">未登录</div>
          <div class="profile-sub">登录后即可报名和发起活动</div>
        </div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-item"><div class="stat-num">—</div><div class="stat-lb">我报名的</div></div>
      <div class="stat-item"><div class="stat-num">—</div><div class="stat-lb">我发布的</div></div>
      <div class="stat-item"><div class="stat-num">—</div><div class="stat-lb">收到报名</div></div>
    </div>
    <div class="px" style="margin-top:18px">
      <button class="btn btn-primary" id="btnLogin">微信一键登录</button>
    </div>
    <div class="menu" style="margin-top:14px">
      <div class="menu-row" onclick="toast('原型示意：跳转关于页')">
        <span class="menu-ico">ℹ</span><span>关于趣聚</span><span class="menu-arrow">›</span>
      </div>
    </div>`;
  }

  const totalJoins = EVENTS.filter(e => isHost(e)).reduce((s, e) => s + e.joiners.length, 0);
  return `
  <div class="profile-hd">
    <div class="profile-row">
      <img src="${state.user.avatar}" alt="" />
      <div>
        <div class="profile-name">${state.user.nickname}</div>
        <div class="profile-sub">微信用户 · 已授权</div>
      </div>
    </div>
  </div>

  <div class="stat-card">
    <div class="stat-item" data-nav="myJoined">
      <div class="stat-num">${joinedCount()}</div><div class="stat-lb">我报名的</div>
    </div>
    <div class="stat-item" data-nav="myHosted">
      <div class="stat-num">${hostedCount()}</div><div class="stat-lb">我发布的</div>
    </div>
    <div class="stat-item" data-nav="myHosted">
      <div class="stat-num">${totalJoins}</div><div class="stat-lb">收到报名</div>
    </div>
  </div>

  <div class="menu">
    <div class="menu-row" data-nav="myJoined">
      <span class="menu-ico">🎫</span><span>我的报名</span>
      ${joinedCount() > 0 ? `<span class="menu-badge">${joinedCount()}</span>` : ''}
      <span class="menu-arrow">›</span>
    </div>
    <div class="menu-row" data-nav="myHosted">
      <span class="menu-ico">📋</span><span>我发布的活动</span>
      <span class="menu-arrow">›</span>
    </div>
    <div class="menu-row" data-nav="publish">
      <span class="menu-ico">➕</span><span>发布新活动</span>
      <span class="menu-arrow">›</span>
    </div>
  </div>

  <div class="menu">
    <div class="menu-row" onclick="toast('原型示意：跳转设置页')">
      <span class="menu-ico">⚙</span><span>设置</span><span class="menu-arrow">›</span>
    </div>
    <div class="menu-row" id="btnLogout">
      <span class="menu-ico">↩</span><span style="color:#fa5151">退出登录</span>
    </div>
  </div>
  <div style="height:24px"></div>`;
}

/* ============================================================
   页面：我的报名
   ============================================================ */
function viewMyJoined() {
  const list = EVENTS.filter(e => isJoined(e)).sort((a, b) => a.startTime - b.startTime);
  return `
  <div class="px" style="padding-top:14px;padding-bottom:24px">
    ${list.length === 0 ? `
      <div class="empty">
        <div class="empty-ico">🎫</div>
        <div class="empty-txt">还没有报名任何活动<br/>去首页看看有什么好玩的</div>
        <button class="btn btn-primary" data-nav="home">去逛逛</button>
      </div>` :
      list.map(ev => {
        const st = statusOf(ev);
        const ended = st.key === 'end';
        return `
        <div class="card" style="margin-bottom:12px">
          <div style="display:flex;gap:11px;padding:13px;cursor:pointer" data-open="${ev.id}">
            <img src="${ev.cover}" style="width:74px;height:74px;border-radius:8px;object-fit:cover;flex-shrink:0" alt=""/>
            <div style="flex:1;min-width:0">
              <div style="font-size:14px;font-weight:600;line-height:1.4;margin-bottom:7px;
                display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${ev.title}</div>
              <div style="font-size:11.5px;color:#999;margin-bottom:3px">🕐 ${fmtShort(ev.startTime)}</div>
              <div style="font-size:11.5px;color:#999">📍 ${ev.location}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;
            padding:9px 13px;border-top:1px solid var(--line)">
            <span class="ev-status ${st.cls}" style="position:static">${st.text}</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn-ghost btn-sm" data-open="${ev.id}">查看详情</button>
              ${ended ? '' : `<button class="btn btn-danger btn-sm" data-cancel="${ev.id}">取消报名</button>`}
            </div>
          </div>
        </div>`;
      }).join('')}
  </div>`;
}

/* ============================================================
   页面：我发布的活动
   ============================================================ */
function viewMyHosted() {
  const list = EVENTS.filter(e => isHost(e) || (state.role === 'host' && e.host.id === 'u_101'));
  return `
  <div class="px" style="padding-top:14px;padding-bottom:24px">
    ${list.length === 0 ? `
      <div class="empty">
        <div class="empty-ico">📋</div>
        <div class="empty-txt">还没有发布过活动</div>
        <button class="btn btn-primary" data-nav="publish">发布第一个活动</button>
      </div>` :
      list.map(ev => {
        const st = statusOf(ev);
        return `
        <div class="mg-card">
          <div class="mg-top">
            <img src="${ev.cover}" alt=""/>
            <div class="mg-info">
              <div class="mg-title">${ev.title}</div>
              <div class="mg-sub">🕐 ${fmtShort(ev.startTime)}</div>
              <div class="mg-sub" style="margin-top:3px">📍 ${ev.location}</div>
            </div>
            <span class="ev-status ${st.cls}" style="position:static;align-self:flex-start">${st.text}</span>
          </div>
          <div style="padding:0 13px 12px;display:flex;align-items:center;justify-content:space-between">
            <div style="font-size:13px;color:#333">
              已报名 <b style="color:#07c160;font-size:15px">${ev.joiners.length}</b>
              <span style="color:#bbb">/${ev.capacity}</span> 人
            </div>
            <div class="ava-row">
              ${ev.joiners.slice(0, 4).map(j => `<img src="${j.user.avatar}" alt=""/>`).join('')}
              ${ev.joiners.length > 4 ? `<div class="ava-more">+${ev.joiners.length - 4}</div>` : ''}
            </div>
          </div>
          <div class="mg-bar">
            <div data-joiners="${ev.id}">报名名单</div>
            <div data-open="${ev.id}">查看活动</div>
            <div onclick="toast('原型示意：编辑活动')">编辑</div>
          </div>
        </div>`;
      }).join('')}
  </div>`;
}

/* ============================================================
   页面：报名名单
   ============================================================ */
function viewJoiners() {
  const ev = getEvent(state.lastEventId);
  if (!ev) return `<div class="empty"><div class="empty-txt">活动不存在</div></div>`;
  return `
  <div style="background:#fff;padding:13px 14px;border-bottom:1px solid var(--line)">
    <div style="font-size:14.5px;font-weight:600;margin-bottom:5px">${ev.title}</div>
    <div style="font-size:12px;color:#999">
      共 <b style="color:#07c160">${ev.joiners.length}</b> 人报名 · 名额上限 ${ev.capacity} 人
    </div>
  </div>
  ${ev.joiners.length === 0 ? `
    <div class="empty">
      <div class="empty-ico">👥</div>
      <div class="empty-txt">还没有人报名<br/>可以分享给朋友邀请他们参加</div>
    </div>` : `
    <div style="background:#fff;margin-top:10px">
      ${ev.joiners.map((j, i) => `
        <div class="join-row">
          <img src="${j.user.avatar}" alt=""/>
          <div>
            <div class="join-nm">${j.user.nickname}${j.user.id === state.user?.id ? '（我）' : ''}</div>
            <div class="join-tm">报名于 ${fmtShort(j.time)}</div>
          </div>
          <span class="join-idx">#${i + 1}</span>
        </div>`).join('')}
    </div>
    <div style="padding:16px">
      <button class="btn btn-outline" onclick="toast('原型示意：生成分享卡片')">分享活动给别人</button>
    </div>`}`;
}

/* ============================================================
   页面：登录
   ============================================================ */
function viewLogin() {
  return `
  <div style="padding:56px 24px 0;text-align:center">
    <div style="width:74px;height:74px;border-radius:20px;margin:0 auto 20px;
      background:linear-gradient(135deg,#07c160,#03a9f4);display:flex;align-items:center;
      justify-content:center;color:#fff;font-size:26px;font-weight:700">趣聚</div>
    <h2 style="font-size:19px;margin:0 0 8px">登录趣聚</h2>
    <p style="font-size:13px;color:#999;line-height:1.7;margin:0 0 34px">
      登录后即可报名活动、发布自己的活动<br/>我们仅获取你的昵称和头像
    </p>
    <button class="btn btn-primary" id="btnWxLogin">
      <span style="font-size:16px">✆</span> 微信一键登录
    </button>
    <button class="btn btn-ghost" style="margin-top:10px" id="btnPhoneLogin">手机号验证码登录</button>
    <p style="font-size:11px;color:#c0c4cc;margin-top:26px;line-height:1.7">
      登录代表同意《用户协议》和《隐私政策》
    </p>
  </div>`;
}

/* ============================================================
   事件绑定
   ============================================================ */
function bindScreen() {
  // 打开详情
  screen.querySelectorAll('[data-open]').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      go('detail', { id: el.dataset.open });
    });
  });

  // 分类
  screen.querySelectorAll('[data-cat]').forEach(el => {
    el.addEventListener('click', () => {
      state.category = el.dataset.cat;
      render();
    });
  });

  // 搜索
  const si = $('#searchInput');
  if (si) {
    si.addEventListener('input', () => {
      state.keyword = si.value;
      const pos = si.selectionStart;
      render();
      const n = $('#searchInput');
      if (n) { n.focus(); n.setSelectionRange(pos, pos); }
    });
  }

  // 侧边/内页导航
  screen.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => {
      const p = el.dataset.nav;
      state.history = [];
      if (p === 'home' || p === 'mine') { state.page = p; render(); }
      else go(p);
    });
  });

  // 详情页按钮
  const bj = $('#btnJoin');
  if (bj) bj.addEventListener('click', () => doJoin(state.lastEventId));
  const bc = $('#btnCancel');
  if (bc) bc.addEventListener('click', () => doCancel(state.lastEventId));
  const bm = $('#btnManage');
  if (bm) bm.addEventListener('click', () => go('joiners', { id: state.lastEventId }));
  const sa = $('#seeAll');
  if (sa) sa.addEventListener('click', () => go('joiners', { id: state.lastEventId }));

  // 报名名单
  screen.querySelectorAll('[data-joiners]').forEach(el => {
    el.addEventListener('click', () => go('joiners', { id: el.dataset.joiners }));
  });
  screen.querySelectorAll('[data-cancel]').forEach(el => {
    el.addEventListener('click', e => { e.stopPropagation(); doCancel(el.dataset.cancel); });
  });

  // 登录 / 退出
  const bl = $('#btnLogin');
  if (bl) bl.addEventListener('click', () => go('login'));
  const bw = $('#btnWxLogin');
  if (bw) bw.addEventListener('click', () => doLogin());
  const bp = $('#btnPhoneLogin');
  if (bp) bp.addEventListener('click', () => doLogin());
  const bo = $('#btnLogout');
  if (bo) bo.addEventListener('click', () => {
    state.loggedIn = false; state.user = null; state.role = 'guest';
    syncRoleBtns(); toast('已退出登录');
    state.history = []; state.page = 'mine'; render();
  });

  // 发布页
  const addC = $('#addCover');
  if (addC) addC.addEventListener('click', () => {
    draft.cover = cover('new' + Date.now(), '#07c160', '#03a9f4', '🎉');
    render();
  });
  const delC = $('#delCover');
  if (delC) delC.addEventListener('click', () => { draft.cover = null; render(); });

  screen.querySelectorAll('[data-pcat]').forEach(el => {
    el.addEventListener('click', () => { draft.category = el.dataset.pcat; render(); });
  });

  const fDesc = $('#fDesc');
  if (fDesc) {
    const cnt = $('#descCount');
    const upd = () => { if (cnt) cnt.textContent = `${fDesc.value.length} / 800`; };
    upd();
    fDesc.addEventListener('input', upd);
  }

  const bp2 = $('#btnPublish');
  if (bp2) bp2.addEventListener('click', doPublish);
}

/* ---------- 业务动作 ---------- */
function doLogin() {
  state.loggedIn = true;
  state.role = 'user';
  state.user = { ...USERS.me };
  syncRoleBtns();
  state.history = [];
  state.page = 'mine';
  render();
  toast('登录成功');
}

function doJoin(id) {
  const ev = getEvent(id);
  if (!ev) return;
  if (!state.loggedIn) { go('login'); return; }
  if (statusOf(ev).key !== 'open') { toast('无法报名'); return; }
  if (isJoined(ev)) { toast('你已经报名了'); return; }
  ev.joiners.push({ user: state.user, time: Date.now() });
  render();
  toast('报名成功，记得准时参加 🎉', 2000);
}

function doCancel(id) {
  const ev = getEvent(id);
  if (!ev) return;
  ev.joiners = ev.joiners.filter(j => j.user.id !== state.user.id);
  render();
  toast('已取消报名');
}

function doPublish() {
  const g = s => ($(s) ? $(s).value.trim() : '');
  const title = g('#fTitle');
  const location = g('#fLocation');
  const start = g('#fStart');
  const end = g('#fEnd');
  const cap = Number(g('#fCap'));
  const fee = Number(g('#fFee') || 0);
  const desc = g('#fDesc');

  if (!title) return toast('请填写活动标题');
  if (!location) return toast('请填写活动地点');
  if (!start) return toast('请选择开始时间');
  if (!cap || cap < 1) return toast('请填写有效的人数上限');
  if (!desc) return toast('请填写活动详情');

  const startTs = new Date(start).getTime();
  const endTs = end ? new Date(end).getTime() : startTs + 3 * H;
  if (startTs < Date.now()) return toast('开始时间不能早于当前时间');

  const cat = draft.category;
  const emojiMap = { sports: '🏃', outdoor: '🌄', study: '📚', game: '🎮', art: '🎨', party: '🥂', volunteer: '🤝' };
  const newEv = {
    id: 'e' + (++seq),
    title,
    cover: draft.cover || cover('nc' + seq, '#07c160', '#03a9f4', emojiMap[cat] || '🎉'),
    category: cat,
    location,
    address: location,
    startTime: startTs,
    endTime: endTs,
    capacity: cap,
    fee: fee > 0 ? fee : 0,
    host: state.user,
    desc,
    joiners: [],
    createdAt: Date.now(),
  };
  EVENTS.unshift(newEv);

  // 清空草稿
  Object.keys(draft).forEach(k => draft[k] = '');
  draft.category = 'outdoor';

  state.history = [{ page: 'mine' }];
  state.page = 'detail';
  state.lastEventId = newEv.id;
  render();
  toast('发布成功', 1800);
}

/* ---------- 侧栏：导航 & 角色 ---------- */
const NAV_ITEMS = [
  { page: 'home', label: '① 首页 · 活动列表' },
  { page: 'detail', label: '② 活动详情 · 报名' },
  { page: 'publish', label: '③ 发布活动' },
  { page: 'mine', label: '④ 我的' },
  { page: 'myJoined', label: '⑤ 我的报名' },
  { page: 'myHosted', label: '⑥ 我发布的活动' },
  { page: 'joiners', label: '⑦ 报名名单' },
  { page: 'login', label: '⑧ 授权登录' },
];

function buildNav() {
  $('#navlist').innerHTML = NAV_ITEMS.map(n =>
    `<div class="navitem" data-page="${n.page}">${n.label}</div>`).join('');
  $('#navlist').querySelectorAll('.navitem').forEach(el => {
    el.addEventListener('click', () => {
      const p = el.dataset.page;
      state.history = [];
      if (p === 'detail' || p === 'joiners') {
        state.lastEventId = state.lastEventId || 'e1';
      }
      if ((p === 'myJoined' || p === 'myHosted' || p === 'publish' || p === 'joiners') && !state.loggedIn) {
        state.page = 'login';
      } else {
        state.page = p;
      }
      render();
      screen.scrollTop = 0;
    });
  });
}

function syncRoleBtns() {
  document.querySelectorAll('.role-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.role === state.role);
  });
}

document.querySelectorAll('.role-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const r = btn.dataset.role;
    state.role = r;
    state.history = [];
    if (r === 'guest') {
      state.loggedIn = false; state.user = null;
      state.page = 'home';
      toast('已切换为未登录游客');
    } else if (r === 'user') {
      state.loggedIn = true;
      state.user = { ...USERS.me };
      // 确保至少有一条报名记录，方便演示取消报名
      const ev = getEvent('e2');
      if (!ev.joiners.some(j => j.user.id === USERS.me.id)) {
        ev.joiners.push({ user: { ...USERS.me }, time: Date.now() - 6 * H });
      }
      state.page = 'mine';
      toast('已切换为普通用户（含 1 条报名记录）');
    } else {
      state.loggedIn = true;
      state.user = { ...USERS.hosts[0] };  // 周末骑行club，发布过 e1 / e6
      state.page = 'myHosted';
      toast('已切换为发布者（名下 2 个活动）');
    }
    syncRoleBtns();
    render();
    screen.scrollTop = 0;
  });
});

/* ---------- 顶栏与 TabBar ---------- */
$('#navBack').addEventListener('click', back);
$('#tabbar').querySelectorAll('.tab').forEach(t => {
  t.addEventListener('click', () => {
    state.history = [];
    state.page = t.dataset.tab;
    render();
    screen.scrollTop = 0;
  });
});

/* ---------- 时钟 ---------- */
function tickClock() {
  const d = new Date();
  $('#clock').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}
setInterval(tickClock, 30000);
tickClock();

/* ---------- 启动 ---------- */
buildNav();
syncRoleBtns();
render();
