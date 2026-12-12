# 趣聚 · 设计文档

> 微信小程序「活动发布与报名」的完整设计说明。本文件是原型 → 开发之间的契约。

## 1. 产品定义

**一句话**：任何人可以发起一场活动，任何人可以报名参加，发起人能看见谁来。

**核心用户**

| 角色 | 诉求 | 关键路径 |
|---|---|---|
| 参与者 | 找到同城好玩的活动，一键报名 | 首页 → 详情 → 报名 |
| 发起人 | 低成本组织活动，掌握参与名单 | 发布 → 分享 → 看名单 |

**产品原则**

1. **报名零摩擦**：登录后详情页只有一颗按钮，不做二次确认弹窗。
2. **名单即价值**：发起人最关心「谁来、来了几个」，名单入口要在一级路径上。
3. **不做聊天**：活动沟通交给微信群，详情页「联系发起人」只提供复制联系方式/跳转，避免做 IM。

## 2. 页面清单

| # | 页面 | 路径 | 说明 |
|---|---|---|---|
| 1 | 首页 | `pages/index/index` | 搜索 + 分类筛选 + 活动流，含已结束区 |
| 2 | 活动详情 | `pages/detail/detail?id=` | 封面、时间地点人数费用、详情、发起人、参与者 |
| 3 | 发布活动 | `pages/publish/publish` | 表单，含封面上传、分类选择、时间选择 |
| 4 | 我的 | `pages/mine/mine` | 资料头、三个统计、功能入口 |
| 5 | 我的报名 | `pages/my-joined/my-joined` | 我报名的活动，可取消 |
| 6 | 我发布的活动 | `pages/my-hosted/my-hosted` | 发起人视角，展示报名进度 |
| 7 | 报名名单 | `pages/joiners/joiners?id=` | 参与者列表，按报名时间排序 |

## 3. 核心流程

### 3.1 报名

```
用户点「立即报名」
  ├─ 未登录 → 跳转登录 → 授权成功后回到详情页 → 自动完成报名
  ├─ 已登录 & 名额充足 → 写 enrollments → 按钮变「取消报名」
  ├─ 已登录 & 名额已满 → 按钮置灰「名额已满」
  ├─ 已登录 & 活动已结束 → 按钮置灰「活动已结束」
  └─ 本人是发起人 → 按钮为「管理活动（N 人已报名）」→ 跳名单页
```

**并发控制（关键）**：报名必须用「条件更新 + 唯一索引」双保险，防止超额。

```sql
-- 唯一索引
UNIQUE KEY uk_event_user (event_id, user_id, status)

-- 报名：一条 SQL 完成占位，changedRows = 0 即为已报名或已满
UPDATE events
SET joined_count = joined_count + 1
WHERE id = ? AND status = 'published'
  AND joined_count < capacity
  AND start_time > NOW();
```

在事务里紧接 `INSERT INTO enrollments`，唯一索引冲突则回滚。

### 3.2 取消报名

- 只允许取消**未开始**的活动；活动开始后按钮消失。
- 取消是软删除：`enrollments.status = 'cancelled'`，同时 `joined_count-1`。
- 取消后重新报名，复用原记录（把 status 改回 `joined`），不新增行。

### 3.3 发布

- 必填：封面、标题、分类、地点、开始时间、人数上限、详情。
- 结束时间选填，默认开始时间 +3h。
- 开始时间不能早于当前时间。

## 4. 数据模型

### users

| 字段 | 类型 | 说明 |
|---|---|---|
| id | VARCHAR(32) PK | 内部用户 ID |
| openid | VARCHAR(64) UNIQUE | 微信 openid |
| unionid | VARCHAR(64) | 有开放平台时返回 |
| nickname | VARCHAR(64) | 昵称 |
| avatar | VARCHAR(255) | 头像 URL（需转存，微信头像链接会过期） |
| created_at | DATETIME | |

### events

| 字段 | 类型 | 说明 |
|---|---|---|
| id | VARCHAR(32) PK | |
| host_id | VARCHAR(32) | 发起人 → users.id |
| title | VARCHAR(80) | |
| cover | VARCHAR(255) | 封面图 URL（COS） |
| category | VARCHAR(16) | sports/outdoor/study/game/art/party/volunteer |
| location_name | VARCHAR(100) | 展示用地名 |
| address | VARCHAR(200) | 详细地址 |
| latitude / longitude | DECIMAL(10,6) | 可选，用于地图 |
| start_time | DATETIME | 开始时间 |
| end_time | DATETIME | 结束时间 |
| capacity | INT | 人数上限 |
| joined_count | INT DEFAULT 0 | 已报名数量（冗余，便于列表展示与并发控制） |
| fee | INT DEFAULT 0 | 人均费用（元，0 为免费） |
| description | TEXT | 活动详情 |
| status | VARCHAR(16) | published / cancelled / deleted |
| created_at / updated_at | DATETIME | |

索引：`idx_status_start (status, start_time)`、`idx_category (category)`、`idx_host (host_id)`

### enrollments

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK AUTO | |
| event_id | VARCHAR(32) | |
| user_id | VARCHAR(32) | |
| status | VARCHAR(16) | joined / cancelled |
| created_at | DATETIME | 报名时间 |
| updated_at | DATETIME | |

唯一索引：`uk_event_user (event_id, user_id)`；普通索引：`idx_event_status (event_id, status)`、`idx_user (user_id)`

> `joined_count` 与 `enrollments` 存在冗余。以 `enrollments` 为事实来源，`joined_count` 为加速字段，在报名/取消事务内同步更新。提供每日校对任务兜底。

## 5. 接口设计

统一前缀 `/api`，统一响应：

```json
{ "code": 0, "message": "ok", "data": {} }
```

`code` 非 0 即业务错误；HTTP 层只用 200 / 401 / 500。

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/auth/login` | 否 | 传 `code`，返回 token + user |
| GET | `/api/events` | 否 | 列表，参数 `category` `keyword` `page` `pageSize` |
| GET | `/api/events/:id` | 否 | 详情，含 host、joiners 前 10 位、`myStatus` |
| POST | `/api/events` | 是 | 发布活动 |
| PATCH | `/api/events/:id` | 是 | 编辑（仅发起人） |
| DELETE | `/api/events/:id` | 是 | 软删除（仅发起人） |
| POST | `/api/events/:id/join` | 是 | 报名 |
| DELETE | `/api/events/:id/join` | 是 | 取消报名 |
| GET | `/api/events/:id/joiners` | 是 | 报名名单（仅发起人） |
| GET | `/api/me/events` | 是 | `?type=joined` / `?type=hosted` |
| POST | `/api/upload` | 是 | 获取 COS 直传签名 |

**详情接口返回示例**

```json
{
  "code": 0,
  "data": {
    "id": "e1",
    "title": "梧桐山日出徒步 · 周末轻装登顶",
    "cover": "https://cos.example.com/cover.jpg",
    "category": "outdoor",
    "locationName": "深圳 · 梧桐山北门集合",
    "address": "罗湖区梧桐山北大门停车场",
    "startTime": "2026-12-14T05:30:00+08:00",
    "endTime": "2026-12-14T11:30:00+08:00",
    "capacity": 20,
    "joinedCount": 6,
    "fee": 0,
    "description": "……",
    "host": { "id": "u_101", "nickname": "周末骑行club", "avatar": "…" },
    "joiners": [{ "id": "u_201", "nickname": "陈默", "avatar": "…", "joinedAt": "…" }],
    "myStatus": "joined",
    "isHost": false,
    "status": "published"
  }
}
```

`myStatus` 取值：`joined` / `cancelled` / `none`。

## 6. 技术方案

| 层 | 选型 | 说明 |
|---|---|---|
| 小程序端 | 原生 WXML/WXSS/JS（或 Skyline） | 页面少，原生最轻 |
| 后端 | Node.js 20 + Express + TypeScript | 选定的自建方案 |
| 数据库 | MySQL 8 | 事务 + 唯一索引，适合报名并发控制 |
| 图片存储 | 腾讯云 COS | 小程序端拿签名直传，不经服务器 |
| 部署 | 腾讯云 CVM + Nginx + PM2 | HTTPS 反代，域名需 ICP 备案 |
| 鉴权 | JWT（7 天） | `wx.login` 的 code 换 session，服务端签发 |

### 小程序端目录

```
miniprogram/
├── app.js / app.json / app.wxss
├── pages/
│   ├── index/          # 首页
│   ├── detail/         # 详情
│   ├── publish/        # 发布
│   ├── mine/           # 我的
│   ├── my-joined/
│   ├── my-hosted/
│   └── joiners/
├── components/
│   ├── event-card/     # 活动卡片（首页/列表复用）
│   └── avatar-group/   # 头像堆叠
├── utils/
│   ├── request.js      # 统一请求封装 + token + 401 重登
│   └── format.js       # 时间/费用格式化
└── images/
```

### 服务端目录

```
server/
├── src/
│   ├── app.ts
│   ├── routes/         # auth / events / me / upload
│   ├── services/       # 业务逻辑，事务在此层
│   ├── models/         # 数据访问
│   ├── middleware/     # auth / error / validate
│   └── utils/
├── sql/
│   ├── schema.sql
│   └── seed.sql
└── .env.example
```

## 7. 视觉规范

| 项 | 值 |
|---|---|
| 主色 | `#07C160`（微信绿） |
| 辅助色 | `#576B95`（链接蓝）、`#FA5151`（危险红）、`#FF8F1F`（警示橙） |
| 背景 | `#F5F6F8` |
| 正文 | `#1A1A1A` / 次要 `#888` / 辅助 `#C0C4CC` |
| 圆角 | 卡片 12px、按钮 24px（全圆角）、标签 11px |
| 间距 | 页面左右 16px，卡片内 13px，模块间 12px |
| 字号 | 标题 15-20px / 正文 14px / 辅助 11.5-13px |

## 8. 状态与边界

| 活动状态 | 判定 | 卡片标签 | 详情按钮 |
|---|---|---|---|
| 报名中 | 未开始且未满员 | 绿「报名中」 | 立即报名 |
| 已满员 | 未开始且满员 | 橙「已满员」 | 名额已满（置灰） |
| 已结束 | 超过结束时间 | 灰「已结束」 | 活动已结束（置灰） |
| 本人已报名 | — | 不变 | 取消报名（红框） |
| 本人是发起人 | — | 不变 | 管理活动（N 人已报名） |

**空态**：首页无结果 → 引导换分类；我的报名为空 → 「去逛逛」；名单为空 → 提示分享邀请。

**异常**：报名时名额刚被占满 → 提示「手慢了，名额刚被抢完」；活动已被发起人取消 → 详情页顶部提示条。

## 9. 原型说明

`prototype/index.html` 是纯前端高保真原型，双击即可在浏览器打开。

- 无外部依赖、无需构建、无网络请求，数据全在内存
- 左侧可切换角色：未登录游客 / 普通用户（含 1 条报名记录）/ 活动发布者（名下 2 个活动）
- 覆盖 8 个页面，所有卡片、按钮、Tab 可点击，报名/取消/发布动作真实生效
- 用于确认视觉与交互，**不是**可上线代码

## 10. 待确认

1. 是否需要活动分享卡片（生成海报 / 转发小程序卡片）？建议做，是拉新主路径。
2. 是否需要「审核」机制（普通用户发布的活动先审后发）？涉及运营成本。
3. 费用是线下 AA 还是接微信支付？后者需商户号，建议 v1 先线下。
