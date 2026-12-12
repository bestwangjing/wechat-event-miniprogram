/**
 * 接口清单（供文档页使用）
 * 这里只描述「有哪些接口、要什么参数」，真正的实现仍在 routes/ 里。
 * 改接口时记得同步这个文件。
 */

export interface ParamDef {
  name: string;
  type: string;
  required?: boolean;
  desc: string;
  /** 示例值 */
  example?: string | number | boolean;
  /** 枚举可选值 */
  enum?: string[];
  /** 参数位置 query / body / path / header */
  in: 'path' | 'query' | 'body' | 'header';
}

export interface FieldDef {
  name: string;
  type: string;
  desc: string;
  example?: string | number | boolean;
  enum?: string[];
}

export interface ApiDef {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  title: string;
  group: string;
  auth: boolean;
  desc: string;
  params?: ParamDef[];
  /** 请求体示例（JSON 字符串） */
  bodyExample?: string;
  /** 响应示例（JSON 字符串） */
  responseExample?: string;
  responseFields?: FieldDef[];
}

export const ERROR_CODES = [
  { code: 0, name: 'OK', desc: '成功' },
  { code: 1001, name: 'PARAM_INVALID', desc: '参数不合法' },
  { code: 1002, name: 'UNAUTHORIZED', desc: '未登录或 token 失效（HTTP 401）' },
  { code: 1003, name: 'FORBIDDEN', desc: '无权限（HTTP 403）' },
  { code: 1004, name: 'NOT_FOUND', desc: '资源或接口不存在（HTTP 404）' },
  { code: 2001, name: 'EVENT_NOT_FOUND', desc: '活动不存在或已删除' },
  { code: 2002, name: 'EVENT_FULL', desc: '名额已满' },
  { code: 2003, name: 'EVENT_ENDED', desc: '活动已结束' },
  { code: 2004, name: 'EVENT_CANCELLED', desc: '活动已被发起人取消' },
  { code: 2005, name: 'ALREADY_JOINED', desc: '已报名，不能重复报名' },
  { code: 2006, name: 'NOT_JOINED', desc: '未报名，无法取消' },
  { code: 2007, name: 'EVENT_STARTED', desc: '活动已开始，不能报名/取消' },
  { code: 2008, name: 'NOT_HOST', desc: '不是发起人，无权查看名单' },
  { code: 3001, name: 'WX_LOGIN_FAILED', desc: '微信登录失败' },
  { code: 3002, name: 'UPLOAD_UNAVAILABLE', desc: '对象存储未配置' },
  { code: 9999, name: 'INTERNAL', desc: '服务器内部错误' },
];

export const CATEGORY_ENUM = ['sports', 'outdoor', 'study', 'game', 'art', 'party', 'volunteer'];

export const APIS: ApiDef[] = [
  /* ==================== 系统 ==================== */
  {
    method: 'GET',
    path: '/api/health',
    title: '健康检查',
    group: '系统',
    auth: false,
    desc: '检查服务和数据库连接状态。部署后用于存活探测。',
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "status": "healthy",
    "db": "connected",
    "time": "2026-12-12T02:31:30.605Z"
  }
}`,
  },

  /* ==================== 鉴权 ==================== */
  {
    method: 'POST',
    path: '/api/auth/login',
    title: '微信登录',
    group: '鉴权',
    auth: false,
    desc: `用 wx.login 拿到的 code 换 openid，首次登录自动注册，返回 JWT。

**本地 mock 模式**：未配置 WX_APPID 且 WX_MOCK_LOGIN=true 时，code 可以直接填 openid 登录成指定用户：
- seed_me → 林小野
- seed_101 → 周末骑行club（发起人）
- 其他任意字符串 → 自动创建新用户`,
    params: [
      { name: 'code', type: 'string', required: true, in: 'body', desc: 'wx.login 返回的 code，或 mock 模式下的 openid', example: 'seed_me' },
      { name: 'nickname', type: 'string', in: 'body', desc: '昵称（可选，首次登录时写入）', example: '林小野' },
      { name: 'avatar', type: 'string', in: 'body', desc: '头像 URL（可选）' },
    ],
    bodyExample: `{ "code": "seed_me", "nickname": "林小野" }`,
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "u_demo_me",
      "nickname": "林小野",
      "avatar": ""
    },
    "mock": true
  }
}`,
    responseFields: [
      { name: 'token', type: 'string', desc: 'JWT，后续请求放在 Authorization 头' },
      { name: 'user.id', type: 'string', desc: '内部用户 ID' },
      { name: 'user.nickname', type: 'string', desc: '昵称' },
      { name: 'user.avatar', type: 'string', desc: '头像 URL' },
      { name: 'mock', type: 'boolean', desc: '是否 mock 登录' },
    ],
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    title: '获取当前用户',
    group: '鉴权',
    auth: true,
    desc: '用 token 换当前登录用户信息，可用于校验 token 是否有效。',
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": { "id": "u_demo_me", "nickname": "林小野", "avatar": "" }
}`,
  },
  {
    method: 'PATCH',
    path: '/api/auth/profile',
    title: '修改昵称头像',
    group: '鉴权',
    auth: true,
    desc: '只传要改的字段。昵称最多 32 个字符。',
    params: [
      { name: 'nickname', type: 'string', in: 'body', desc: '新昵称，最多 32 字符' },
      { name: 'avatar', type: 'string', in: 'body', desc: '新头像 URL' },
    ],
    bodyExample: `{ "nickname": "新的昵称" }`,
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": { "id": "u_demo_me", "nickname": "新的昵称", "avatar": "" }
}`,
  },

  /* ==================== 活动 ==================== */
  {
    method: 'GET',
    path: '/api/events',
    title: '活动列表',
    group: '活动',
    auth: false,
    desc: '游客可访问。支持分类、关键词、状态筛选和分页。默认按开始时间升序。',
    params: [
      { name: 'category', type: 'string', in: 'query', desc: '分类筛选', enum: CATEGORY_ENUM },
      { name: 'keyword', type: 'string', in: 'query', desc: '搜索标题、地点、详情', example: '羽毛球' },
      { name: 'status', type: 'string', in: 'query', desc: '时间筛选，默认 all', enum: ['upcoming', 'past', 'all'], example: 'upcoming' },
      { name: 'sort', type: 'string', in: 'query', desc: '排序，默认 start_asc', enum: ['start_asc', 'start_desc', 'new'] },
      { name: 'page', type: 'number', in: 'query', desc: '页码，从 1 开始', example: 1 },
      { name: 'pageSize', type: 'number', in: 'query', desc: '每页数量，最大 50', example: 10 },
    ],
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "items": [
      {
        "id": "e_demo_3",
        "title": "周三晚 · 羽毛球双打约球（中级场）",
        "cover": "https://images.unsplash.com/photo-...",
        "category": "sports",
        "locationName": "深圳 · 福田体育公园羽毛球馆 3 号场",
        "address": "福田区笋岗西路",
        "startTime": "2026-12-13T10:00:00.000Z",
        "endTime": "2026-12-13T12:00:00.000Z",
        "capacity": 8,
        "joinedCount": 3,
        "remaining": 5,
        "fee": 45,
        "status": "open",
        "host": { "id": "u_demo_104", "nickname": "老陈", "avatar": "" }
      }
    ],
    "total": 7,
    "page": 1,
    "pageSize": 10
  }
}`,
    responseFields: [
      { name: 'status', type: 'string', desc: '视图状态：open 报名中 / full 已满员 / end 已结束 / cancelled 已取消', enum: ['open', 'full', 'end', 'cancelled'] },
      { name: 'joinedCount', type: 'number', desc: '已报名人数' },
      { name: 'remaining', type: 'number', desc: '剩余名额' },
      { name: 'fee', type: 'number', desc: '人均费用（元），0 为免费' },
      { name: 'total', type: 'number', desc: '总条数，用于分页' },
    ],
  },
  {
    method: 'GET',
    path: '/api/events/categories',
    title: '分类字典',
    group: '活动',
    auth: false,
    desc: '返回 7 个活动分类，用于前端渲染筛选条。',
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": [
    { "key": "sports", "name": "运动健身" },
    { "key": "outdoor", "name": "户外旅行" },
    { "key": "study", "name": "学习成长" },
    { "key": "game", "name": "桌游娱乐" },
    { "key": "art", "name": "文艺手工" },
    { "key": "party", "name": "聚会社交" },
    { "key": "volunteer", "name": "公益志愿" }
  ]
}`,
  },
  {
    method: 'GET',
    path: '/api/events/:id',
    title: '活动详情',
    group: '活动',
    auth: false,
    desc: `游客可看。带 token 时会返回 myStatus 和 isHost，详情页据此决定按钮形态。

- myStatus = joined → 显示「取消报名」
- myStatus = cancelled → 显示「立即报名」
- myStatus = none → 显示「立即报名」
- isHost = true → 显示「管理活动」`,
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_1' },
    ],
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "id": "e_demo_1",
    "title": "梧桐山日出徒步 · 周末轻装登顶",
    "cover": "https://images.unsplash.com/photo-...",
    "category": "outdoor",
    "locationName": "深圳 · 梧桐山北门集合",
    "address": "罗湖区梧桐山北大门停车场",
    "latitude": null,
    "longitude": null,
    "startTime": "2026-12-13T23:30:25.000Z",
    "endTime": "2026-12-14T05:30:25.000Z",
    "capacity": 20,
    "joinedCount": 6,
    "remaining": 14,
    "fee": 0,
    "description": "周六清晨出发...",
    "host": { "id": "u_demo_101", "nickname": "周末骑行club", "avatar": "" },
    "status": "open",
    "createdAt": "2026-12-09T02:30:25.000Z",
    "joiners": [
      {
        "id": "u_demo_201",
        "nickname": "陈默",
        "avatar": "",
        "joinedAt": "2026-12-10T13:30:25.000Z"
      }
    ],
    "myStatus": "none",
    "isHost": false
  }
}`,
    responseFields: [
      { name: 'joiners', type: 'array', desc: '前 10 位报名者，完整名单走 /joiners（仅发起人）' },
      { name: 'myStatus', type: 'string', desc: '当前用户的报名状态', enum: ['joined', 'cancelled', 'none'] },
      { name: 'isHost', type: 'boolean', desc: '当前用户是否为发起人' },
    ],
  },
  {
    method: 'POST',
    path: '/api/events',
    title: '发布活动',
    group: '活动',
    auth: true,
    desc: `需登录。必填：封面、标题、分类、地点、开始时间、人数上限、详情。

- 开始时间不能早于当前时间
- 不传 endTime 时默认开始后 3 小时
- 封面必须是 http(s) 开头的图片地址`,
    params: [
      { name: 'title', type: 'string', required: true, in: 'body', desc: '标题，2-80 字', example: '周六清晨徒步看日出' },
      { name: 'cover', type: 'string', required: true, in: 'body', desc: '封面图 URL', example: 'https://images.unsplash.com/photo-1551632811?w=750' },
      { name: 'category', type: 'string', required: true, in: 'body', desc: '分类', enum: CATEGORY_ENUM },
      { name: 'locationName', type: 'string', required: true, in: 'body', desc: '展示用地名，2-100 字', example: '深圳 · 梧桐山' },
      { name: 'address', type: 'string', in: 'body', desc: '详细地址，便于导航', example: '北门停车场' },
      { name: 'latitude', type: 'number', in: 'body', desc: '纬度，-90~90，可选' },
      { name: 'longitude', type: 'number', in: 'body', desc: '经度，-180~180，可选' },
      { name: 'startTime', type: 'string', required: true, in: 'body', desc: 'ISO 时间字符串', example: '2026-12-14T05:30:00+08:00' },
      { name: 'endTime', type: 'string', in: 'body', desc: 'ISO 时间字符串，可选' },
      { name: 'capacity', type: 'number', required: true, in: 'body', desc: '人数上限，1-10000', example: 20 },
      { name: 'fee', type: 'number', in: 'body', desc: '人均费用（元），默认 0', example: 0 },
      { name: 'description', type: 'string', required: true, in: 'body', desc: '活动详情，最多 5000 字', example: '一起爬山看日出' },
    ],
    bodyExample: `{
  "title": "周六清晨徒步看日出",
  "cover": "https://images.unsplash.com/photo-1551632811?w=750",
  "category": "outdoor",
  "locationName": "深圳 · 梧桐山",
  "address": "北门停车场",
  "capacity": 20,
  "fee": 0,
  "description": "一起爬山看日出，全程约 5 小时",
  "startTime": "2026-12-14T05:30:00+08:00",
  "endTime": "2026-12-14T11:30:00+08:00"
}`,
    responseExample: `{
  "code": 0,
  "message": "发布成功",
  "data": {
    "id": "e_mxjskycl8e3846",
    "title": "周六清晨徒步看日出",
    "joinedCount": 0,
    "remaining": 20,
    "status": "open"
  }
}`,
  },
  {
    method: 'PATCH',
    path: '/api/events/:id',
    title: '编辑活动',
    group: '活动',
    auth: true,
    desc: `仅发起人可操作（非发起人返回 403）。只传要改的字段。

人数上限不能改到小于已报名人数。`,
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_1' },
      { name: 'title', type: 'string', in: 'body', desc: '新标题' },
      { name: 'capacity', type: 'number', in: 'body', desc: '新人数上限，不能小于已报名数' },
    ],
    bodyExample: `{ "title": "周六清晨徒步看日出（改期）" }`,
    responseExample: `{ "code": 0, "message": "已更新", "data": { "id": "e_demo_1", "title": "周六清晨徒步看日出（改期）" } }`,
  },
  {
    method: 'DELETE',
    path: '/api/events/:id',
    title: '取消活动',
    group: '活动',
    auth: true,
    desc: '仅发起人。软删除，活动会从列表移除，已报名用户看到「已取消」。',
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_1' },
    ],
    responseExample: `{ "code": 0, "message": "活动已取消", "data": null }`,
  },

  /* ==================== 报名 ==================== */
  {
    method: 'POST',
    path: '/api/events/:id/join',
    title: '报名',
    group: '报名',
    auth: true,
    desc: `需登录。并发安全：用事务 + 行锁 + 条件 UPDATE，名额满了直接失败，不会超额。

失败情况：
- 已报名 → 2005
- 名额已满 → 2002
- 活动已开始 → 2007
- 自己是发起人 → 1001`,
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_4' },
    ],
    responseExample: `{ "code": 0, "message": "报名成功", "data": { "joinedCount": 4 } }`,
    responseFields: [
      { name: 'joinedCount', type: 'number', desc: '报名后的最新已报名人数' },
    ],
  },
  {
    method: 'DELETE',
    path: '/api/events/:id/join',
    title: '取消报名',
    group: '报名',
    auth: true,
    desc: `软删除报名记录，名额自动释放。活动开始后不允许取消（返回 2007）。`,
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_4' },
    ],
    responseExample: `{ "code": 0, "message": "已取消报名", "data": { "joinedCount": 3 } }`,
  },
  {
    method: 'GET',
    path: '/api/events/:id/joiners',
    title: '报名名单',
    group: '报名',
    auth: true,
    desc: `**仅发起人**可访问，其他人返回 403。按报名时间升序排列。`,
    params: [
      { name: 'id', type: 'string', required: true, in: 'path', desc: '活动 ID', example: 'e_demo_1' },
      { name: 'page', type: 'number', in: 'query', desc: '页码', example: 1 },
      { name: 'pageSize', type: 'number', in: 'query', desc: '每页数量，最大 50', example: 50 },
    ],
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "event": {
      "id": "e_demo_1",
      "title": "梧桐山日出徒步 · 周末轻装登顶",
      "capacity": 20,
      "joinedCount": 6
    },
    "items": [
      {
        "id": "u_demo_201",
        "nickname": "陈默",
        "avatar": "",
        "joinedAt": "2026-12-10T13:30:25.000Z"
      }
    ],
    "total": 6,
    "page": 1,
    "pageSize": 50
  }
}`,
  },

  /* ==================== 我的 ==================== */
  {
    method: 'GET',
    path: '/api/events/me/events',
    title: '我的报名 / 我发布的活动',
    group: '我的',
    auth: true,
    desc: 'type=joined 返回我报名的活动，type=hosted 返回我发布的活动。',
    params: [
      { name: 'type', type: 'string', required: true, in: 'query', desc: 'joined 或 hosted', enum: ['joined', 'hosted'], example: 'joined' },
      { name: 'page', type: 'number', in: 'query', desc: '页码', example: 1 },
      { name: 'pageSize', type: 'number', in: 'query', desc: '每页数量，最大 50', example: 20 },
    ],
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "items": [
      {
        "id": "e_demo_4",
        "title": "零基础陶艺体验 | 手捏一只马克杯",
        "startTime": "2026-12-15T04:30:25.000Z",
        "status": "open",
        "joinedCount": 4
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  }
}`,
  },
  {
    method: 'GET',
    path: '/api/events/me/stats',
    title: '我的统计',
    group: '我的',
    auth: true,
    desc: '「我的」页面顶部的三个数字。joined 只统计未结束的活动。',
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": { "joined": 1, "hosted": 0, "received": 0 }
}`,
    responseFields: [
      { name: 'joined', type: 'number', desc: '我报名的（仅未结束）' },
      { name: 'hosted', type: 'number', desc: '我发布的活动数' },
      { name: 'received', type: 'number', desc: '我发布的活动收到的报名总人次' },
    ],
  },

  /* ==================== 上传 ==================== */
  {
    method: 'POST',
    path: '/api/upload/signature',
    title: '获取图片上传签名',
    group: '上传',
    auth: true,
    desc: `返回腾讯云 COS 预签名上传地址。小程序端拿到后用 PUT 方法直接上传文件到该地址，密钥不下发到客户端。

未配置 COS 时返回 3002（HTTP 503），前端降级用默认封面。`,
    params: [
      { name: 'ext', type: 'string', in: 'body', desc: '文件扩展名，默认 jpg', example: 'jpg' },
    ],
    bodyExample: `{ "ext": "jpg" }`,
    responseExample: `{
  "code": 0,
  "message": "ok",
  "data": {
    "key": "events/2026-12-12/img_xxx.jpg",
    "uploadUrl": "https://bucket.cos.ap-guangzhou.myqcloud.com/events/2026-12-12/img_xxx.jpg",
    "url": "https://bucket.cos.ap-guangzhou.myqcloud.com/events/2026-12-12/img_xxx.jpg",
    "authorization": "q-sign-algorithm=sha1&q-ak=...",
    "contentType": "image/jpeg",
    "expiresAt": 1797043189000
  }
}`,
    responseFields: [
      { name: 'uploadUrl', type: 'string', desc: 'PUT 上传目标地址' },
      { name: 'url', type: 'string', desc: '上传完成后的公开访问地址，用它填活动的 cover 字段' },
      { name: 'authorization', type: 'string', desc: '签名，放在 PUT 请求的 Authorization 头' },
      { name: 'expiresAt', type: 'number', desc: '签名过期时间（毫秒时间戳），15 分钟有效' },
    ],
  },
];

export const GROUPS = ['系统', '鉴权', '活动', '报名', '我的', '上传'];
