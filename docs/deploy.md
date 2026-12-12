# 部署指南

从本地跑通到正式上线，按顺序做。

## 0. 前置：账号与资质

先把 [`小程序0到1环境准备清单.csv`](../小程序0到1环境准备清单.csv) 里的项目备齐。

**两个卡点，越早启动越好：**

| 事项 | 周期 | 说明 |
|---|---|---|
| ICP 备案 | 3-20 个工作日 | 没有备案就没有合法域名，真机无法请求后端 |
| 小程序代码审核 | 1-7 天 | 首次提交审核，驳回需重来 |

## 1. 服务器准备

腾讯云 CVM 2核4G 够用。系统选 Ubuntu 22.04。

```bash
# 安装 Node 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx mysql-server

# 安装 PM2
sudo npm i -g pm2
```

MySQL 初始化：

```bash
sudo mysql_secure_installation
sudo mysql -e "CREATE DATABASE quju DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci;"
sudo mysql -e "CREATE USER 'quju'@'localhost' IDENTIFIED BY '强密码';"
sudo mysql -e "GRANT ALL ON quju.* TO 'quju'@'localhost';"
```

## 2. 部署后端

```bash
# 拉代码
cd /var/www
git clone https://github.com/bestwangjing/wechat-event-miniprogram.git quju
cd quju/server

npm ci
cp .env.example .env
vim .env        # 填生产配置
```

生产 `.env` 必须改这几项：

```ini
NODE_ENV=production
PORT=3000
DB_DRIVER=              # 留空，用 MySQL
DB_USER=quju
DB_PASSWORD=强密码
DB_NAME=quju
JWT_SECRET=用 openssl rand -hex 32 生成
WX_APPID=wx开头的真实appid
WX_SECRET=小程序的AppSecret
WX_MOCK_LOGIN=false     # 生产必须 false
COS_SECRET_ID=
COS_SECRET_KEY=
COS_BUCKET=
COS_REGION=ap-guangzhou
```

```bash
npm run db:init     # 建表
npm run build
pm2 start dist/app.js --name quju-server
pm2 save
pm2 startup         # 开机自启
```

验证：`curl http://127.0.0.1:3000/api/health`

## 3. Nginx + HTTPS

域名解析到服务器 IP 后：

```nginx
server {
    listen 80;
    server_name api.your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }
}
```

证书用 certbot：

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.your-domain.com
```

**小程序强制要求 HTTPS，且证书必须受信任**，自签证书不行。

## 4. 小程序端配置

改 `miniprogram/config.js`：

```js
const ENV = 'prod';
```

并把 `prod.baseUrl` 改成你的域名：

```js
prod: { baseUrl: 'https://api.your-domain.com/api' },
```

## 5. 小程序后台配置

登录 [微信公众平台](https://mp.weixin.qq.com/)，依次配置：

### 5.1 服务器域名

开发管理 → 开发设置 → 服务器域名

| 类型 | 填什么 |
|---|---|
| request 合法域名 | `https://api.your-domain.com` |
| uploadFile 合法域名 | `https://你的bucket.cos.ap-guangzhou.myqcloud.com` |
| downloadFile 合法域名 | 同上 |

### 5.2 用户隐私保护指引

设置 → 服务内容声明 → 用户隐私保护指引。必须声明：

- 微信昵称、头像（用于展示）
- 位置信息（发布活动选地点）
- 相册（上传活动封面）

**不填这个，涉及隐私的接口（chooseLocation / chooseMedia）会直接失败。**

### 5.3 服务类目

设置 → 基本设置 → 服务类目。选「工具 - 信息查询」或「社交 - 社区/论坛」，注意类目可能需要资质。

## 6. 上传与审核

1. 微信开发者工具 → 上传
2. 公众平台 → 版本管理 → 提交审核
3. 审核通过后点「发布」

## 常见问题

**Q：真机报「不在以下 request 合法域名列表中」**
后台没配域名，或配的不是 HTTPS。开发者工具里的「不校验合法域名」只在开发工具生效，真机不生效。

**Q：登录报 40029 / invalid code**
`WX_APPID` 和 `WX_SECRET` 不匹配，或用的不是当前小程序的 appkey。

**Q：图片上传 403**
COS 存储桶权限问题，或预签名过期（15 分钟）。检查存储桶的跨域设置（CORS）要允许你的域名。

**Q：报名人数超额**
检查是否漏了 `joined_count < capacity` 条件，或没用事务。参考 README 的「报名并发安全」。

**Q：`getSystemInfoSync` 报废弃警告**
项目里已改用 `wx.getDeviceInfo` / `wx.getWindowInfo`，如果自己加了代码注意别用旧 API。

## 回滚

```bash
cd /var/www/quju
git log --oneline -5
git checkout <上一个commit>
cd server && npm ci && npm run build && pm2 restart quju-server
```
