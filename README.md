# 趣聚 · 微信小程序

活动发布与报名平台。任何人可以发起活动，任何人可以报名参加，发起人能看见谁来。

## 当前进度

| 模块 | 状态 |
|---|---|
| 高保真交互原型 | ✅ 完成 |
| 设计文档（数据模型 / 接口 / 流程） | ✅ 完成 |
| Node.js 后端（Express + TypeScript + MySQL） | ✅ 完成，65 项接口自测全通过 |
| 微信小程序前端（7 个页面） | ✅ 完成，静态校验通过 |
| 部署上线 | ⬜ 待部署 |

## 目录

```
.
├── prototype/              高保真交互原型（浏览器直接打开，无依赖）
│   ├── index.html
│   ├── style.css
│   └── app.js
├── docs/
│   └── design.md           需求、数据模型、接口、流程、视觉规范
├── miniprogram/            小程序前端
│   ├── pages/
│   │   ├── index/          首页：搜索 + 分类 + 活动流
│   │   ├── detail/         活动详情：报名 / 取消 / 收藏
│   │   ├── publish/        发布活动（也支持编辑）
│   │   ├── mine/           我的：统计 + 入口
│   │   ├── my-joined/      我的报名
│   │   ├── my-hosted/      我发布的活动
│   │   └── joiners/        报名名单（仅发起人）
│   ├── utils/
│   │   ├── request.js      请求封装 + token + 401 自动重登
│   │   ├── format.js       时间与文案格式化
│   │   └── ui.js           toast / loading / confirm
│   ├── config.js           环境配置（改 baseUrl 在这里）
│   └── check.js            静态校验脚本
├── server/                 Node.js 后端
│   ├── src/
│   │   ├── app.ts          入口
│   │   ├── routes/         auth / events / upload
│   │   ├── services/       event / user 业务逻辑（事务在这里）
│   │   ├── middleware/     auth / error
│   │   └── scripts/        init-db / seed / smoke-test
│   ├── sql/
│   │   ├── schema.sql      建表
│   │   └── seed.sql        演示数据
│   └── .env.example
└── 小程序0到1环境准备清单.csv
```

## 快速开始

### 1. 后端

```bash
cd server
npm install
cp .env.example .env     # 按需修改
```

**方式 A：有 MySQL（推荐，与生产一致）**

```bash
npm run db:init      # 建库建表
npm run db:seed      # 导入演示数据（可选）
npm run dev          # 起服务
```

`.env` 关键项：

```ini
DB_DRIVER=            # 留空即用 MySQL
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=quju
WX_MOCK_LOGIN=true    # 没有 appid 时开 mock 登录
JWT_SECRET=随便一串长随机字符串
```

**方式 B：没有 MySQL（零配置）**

`.env` 里设 `DB_DRIVER=sqlite`，然后 `npm run dev`，会自动建表并用 SQLite 文件库跑起来。
仅用于本地自测，**不要用于生产**。

服务起来后：

| 地址 | 内容 |
|---|---|
| `http://localhost:3000/docs` | **接口文档页**（浏览器直接打开，可搜索、可试发请求） |
| `http://localhost:3000/` | 自动跳转到文档页 |
| `http://localhost:3000/docs/json` | 接口清单 JSON，可用于生成 SDK |
| `http://localhost:3000/api/health` | 健康检查 |

文档页支持：按分组浏览、搜索接口、展开看参数表、复制请求体、粘贴 token 后直接点「发送」试调接口。

### 一键启动

```bash
# Windows：双击 server/start.bat
# macOS / Linux / Git Bash：
bash server/start.sh
```

脚本会自动装依赖、缺 `.env` 时从模板创建、然后起服务。

### 本地开发用 mock 登录

没有微信 appid 时，`WX_MOCK_LOGIN=true` 下登录不校验真实微信身份，直接用 code 登录：

| code 填什么 | 登录成谁 |
|---|---|
| `seed_me` | 林小野（种子数据里的普通用户） |
| `seed_101` | 周末骑行club（发布了 2 个活动，可看报名名单） |
| `seed_103` | 城市读书会（发布读书会活动） |
| 任意其他字符串 | 自动创建新用户 |

```bash
# 拿 token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"code":"seed_101"}'

# 带 token 调受保护接口
curl http://localhost:3000/api/events/me/stats \
  -H "Authorization: Bearer <上一步返回的 token>"
```

### 导入演示数据

```bash
cd server
npm run db:seed
```

会清空三张业务表后重新写入 12 个用户、7 个活动、25 条报名记录，覆盖
「报名中 / 已满员 / 已结束 / 已取消」四种状态。

### 2. 小程序

1. 用微信开发者工具打开 `miniprogram/` 目录
2. 详情 → 本地设置 → 勾选 **不校验合法域名**（本地开发必须）
3. 确认 `miniprogram/config.js` 里 `baseUrl` 指向你的后端
4. 编译预览

没有正式 appid 时，开发者工具选「测试号」也能跑通全部流程。

### 3. 自测

```bash
cd server
npm run test                # 65 项接口自测，用 SQLite 内存库，不需要 MySQL

cd ..
node miniprogram/check.js   # 小程序静态校验：语法、文件齐全、事件绑定、模块引用
```

## 实现要点

### 报名并发安全

这是本项目最关键的一处设计。报名不能「先查后插」——两个人同时点会都查到有名额，最后超额。

后端用**事务 + 行锁 + 条件更新**三层保障：

```sql
-- 1. 事务内先锁行
SELECT * FROM events WHERE id = ? FOR UPDATE;

-- 2. 条件更新占位：名额已满则影响 0 行
UPDATE events SET joined_count = joined_count + 1
WHERE id = ? AND status = 'published' AND joined_count < capacity;
```

第 2 步 `affectedRows === 0` 直接抛「名额刚被抢完」。再加 `enrollments` 表的唯一索引 `(event_id, user_id)` 兜底防重复报名。

自测里有专门的并发用例：10 个用户同时抢 1 个名额，验证只有 1 个成功、`joined_count` 不超额。

### 取消报名

- 软删除：`enrollments.status = 'cancelled'`，不删行
- 同时 `joined_count - 1`（用 `GREATEST(..., 0)` 防负数）
- 重新报名复用原行，不会撞唯一索引
- 活动开始后不允许取消

### 登录

`wx.login` 拿 code → 服务端调微信 `jscode2session` 换 openid → 首次自动注册 → 签发 JWT（7 天）。

未配置 `WX_APPID` 且 `WX_MOCK_LOGIN=true` 时，用 code 派生稳定的 mock openid，方便本地调试。

前端 `utils/request.js` 里 401 会自动静默重登并重试一次，用户无感。

### 图片上传

服务端算好 COS 预签名 URL 返回，小程序端直接把文件 `PUT` 上去。**密钥不下发到客户端**。

未配置 COS 时，发布页会降级用分类默认封面，功能不阻塞。

### 权限

| 接口 | 谁能看 |
|---|---|
| 活动列表 / 详情 | 所有人（游客可浏览） |
| 报名 / 取消 / 发布 | 需登录 |
| 编辑 / 取消活动 | 仅发起人 |
| 报名名单 | 仅发起人（其他人 403） |

## 接口一览

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/auth/login` | - | code 换 token |
| GET | `/api/auth/me` | ✓ | 当前用户 |
| PATCH | `/api/auth/profile` | ✓ | 改昵称头像 |
| GET | `/api/events` | - | 列表，支持 category / keyword / status / 分页 |
| GET | `/api/events/categories` | - | 分类字典 |
| GET | `/api/events/:id` | 可选 | 详情，含 myStatus / isHost |
| POST | `/api/events` | ✓ | 发布 |
| PATCH | `/api/events/:id` | ✓ | 编辑（仅发起人） |
| DELETE | `/api/events/:id` | ✓ | 取消活动（仅发起人） |
| POST | `/api/events/:id/join` | ✓ | 报名 |
| DELETE | `/api/events/:id/join` | ✓ | 取消报名 |
| GET | `/api/events/:id/joiners` | ✓ | 报名名单（仅发起人） |
| GET | `/api/events/me/events?type=joined\|hosted` | ✓ | 我的报名 / 我发布的 |
| GET | `/api/events/me/stats` | ✓ | 我的统计 |
| POST | `/api/upload/signature` | ✓ | 获取 COS 预签名上传地址 |

统一响应格式：

```json
{ "code": 0, "message": "ok", "data": {} }
```

`code` 非 0 为业务错误。错误码定义见 `server/src/errors.ts`。

## 技术方案

| 层 | 选型 |
|---|---|
| 小程序 | 原生 WXML/WXSS/JS |
| 后端 | Node.js 20 + Express + TypeScript |
| 数据库 | MySQL 8（本地可用 SQLite 自测） |
| 图片 | 腾讯云 COS（服务端签名，客户端直传） |
| 部署 | 腾讯云 CVM + Nginx + PM2 |

## 看原型

```
直接双击 prototype/index.html
```

左侧面板可切换角色，模拟三种身份：

- **未登录游客** — 只能浏览，点报名会跳登录
- **普通用户** — 已报名 1 个活动，可报名/取消
- **活动发布者** — 名下 2 个活动，可查看报名名单

原型覆盖 8 个页面：首页、活动详情、发布活动、我的、我的报名、我发布的活动、报名名单、授权登录。

## 环境准备

真实的开发到上线需要备齐一批账号与资质，见 [`小程序0到1环境准备清单.csv`](./小程序0到1环境准备清单.csv)。

**关键卡点**：ICP 备案需 3-20 个工作日，必须最先启动，否则前端做完也无法真机联调。

## 文档

- [设计文档](docs/design.md) — 产品定义、页面清单、核心流程、数据模型、接口设计、视觉规范
