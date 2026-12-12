-- ============================================================
-- 趣聚 · 演示数据（SQLite 版）
-- 用法：npm run db:seed（DB_DRIVER=sqlite 时自动读这个文件）
-- 时间用 datetime('now', '+N day') 保证任何时候导入都是「未来」
-- ============================================================

PRAGMA foreign_keys = OFF;
DELETE FROM enrollments;
DELETE FROM events;
DELETE FROM users;
PRAGMA foreign_keys = ON;

-- ---------------- 用户 ----------------
INSERT INTO users (id, openid, nickname, avatar, created_at) VALUES
('u_demo_me',  'seed_me',  '林小野',       '', datetime('now','-30 day')),
('u_demo_101', 'seed_101', '周末骑行club', '', datetime('now','-60 day')),
('u_demo_102', 'seed_102', '阿May',        '', datetime('now','-45 day')),
('u_demo_103', 'seed_103', '城市读书会',   '', datetime('now','-90 day')),
('u_demo_104', 'seed_104', '老陈',         '', datetime('now','-40 day')),
('u_demo_105', 'seed_105', '手作小讲堂',   '', datetime('now','-35 day')),
('u_demo_201', 'seed_201', '陈默',         '', datetime('now','-20 day')),
('u_demo_202', 'seed_202', '苏晴',         '', datetime('now','-18 day')),
('u_demo_203', 'seed_203', '王浩',         '', datetime('now','-15 day')),
('u_demo_204', 'seed_204', '李念',         '', datetime('now','-12 day')),
('u_demo_205', 'seed_205', '周舟',         '', datetime('now','-9 day')),
('u_demo_206', 'seed_206', '方糖',         '', datetime('now','-6 day'));

-- ---------------- 活动 ----------------
INSERT INTO events
(id, host_id, title, cover, category, location_name, address,
 start_time, end_time, capacity, joined_count, fee, description, status, created_at) VALUES

('e_demo_1', 'u_demo_101', '梧桐山日出徒步 · 周末轻装登顶',
 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=750&h=420&fit=crop',
 'outdoor', '深圳 · 梧桐山北门集合', '罗湖区梧桐山北大门停车场',
 datetime('now','+2 day','+5 hour'), datetime('now','+2 day','+11 hour'),
 20, 6, 0,
 '周六清晨出发，走经典北门—大梧桐顶线路，全程约 5 小时，路上看日出、拍云海。

【强度】中等，需一定体力
【装备】登山鞋、1.5L 水、头灯、保暖外套
【费用】AA 制，交通自理

温馨提示：山顶风大，记得带件防风衣。下雨自动取消，会在群里通知。',
 'published', datetime('now','-3 day')),

('e_demo_2', 'u_demo_103', '城市读书会 | 《置身事内》共读第 6 期',
 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=750&h=420&fit=crop',
 'study', '深圳 · 南山区 · 万象天地言几又', '南山区深南大道 9668 号 L3',
 datetime('now','+4 day','+3 hour'), datetime('now','+4 day','+6 hour'),
 12, 3, 39,
 '本期共读《置身事内》第五、六章，讨论地方政府的土地财政逻辑。

【流程】
19:00-19:30 自由交流
19:30-20:30 领读 + 讨论
20:30-21:00 自由分享与选书

【费用】39 元，含场地和饮品一杯

提前读完章节参加体验更好，没读完也欢迎来听。',
 'published', datetime('now','-5 day')),

('e_demo_3', 'u_demo_104', '周三晚 · 羽毛球双打约球（中级场）',
 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=750&h=420&fit=crop',
 'sports', '深圳 · 福田体育公园羽毛球馆 3 号场', '福田区笋岗西路',
 datetime('now','+1 day','+2 hour'), datetime('now','+1 day','+4 hour'),
 8, 3, 45,
 '固定周三晚约球，中级双打，需要有基本球感和跑位意识。

场地费 180 / 4 小时，按人头均摊，现场转账。
用球统一提供，球拍自带。

人数不满 6 人自动取消。',
 'published', datetime('now','-2 day')),

('e_demo_4', 'u_demo_105', '零基础陶艺体验 | 手捏一只马克杯',
 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=750&h=420&fit=crop',
 'art', '深圳 · 华侨城创意园 手作小讲堂', '南山区恩平街 5 号 A2-102',
 datetime('now','+3 day','+4 hour'), datetime('now','+3 day','+7 hour'),
 10, 2, 128,
 '3 小时手捏一只专属马克杯，从揉泥到成型全部自己动手。

【含】陶泥、工具、烧制、上釉（作品两周后可取或邮寄）
【适合】零基础，老师全程带

穿不怕脏的衣服来就行，围裙我们会提供。',
 'published', datetime('now','-1 day')),

('e_demo_5', 'u_demo_102', '周末桌游局 · 狼人杀 + 阿瓦隆',
 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=750&h=420&fit=crop',
 'game', '广州 · 天河区 谜之屋桌游吧', '天河路 208 号 5 楼',
 datetime('now','-1 day'), datetime('now','-1 day','+4 hour'),
 16, 2, 68,
 '老玩家局，会带新人。狼人杀打到 12 点，之后可续摊。

这条是「已结束」状态的样子。',
 'published', datetime('now','-9 day')),

('e_demo_6', 'u_demo_101', '海珠湖净滩捡跑 · 公益第 3 期',
 'https://images.unsplash.com/photo-1567095761054-7a02e69e5c43?w=750&h=420&fit=crop',
 'volunteer', '广州 · 海珠湖公园南门', '海珠区新滘中路 168 号',
 datetime('now','+5 day','+1 hour'), datetime('now','+5 day','+4 hour'),
 30, 3, 0,
 '捡跑 + 净滩，沿湖 5 公里清理垃圾，同时完成一次轻松跑。

提供：手套、垃圾袋、饮用水
累计志愿时长 3 小时，可开具证明

欢迎带小朋友一起参加（需家长陪同）。',
 'published', datetime('now','-2 day')),

('e_demo_7', 'u_demo_102', '周五下班小酒馆 · 陌生人社交第一场',
 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=750&h=420&fit=crop',
 'party', '广州 · 东山口 微醺小馆', '越秀区庙前西街 12 号',
 datetime('now','+3 day'), datetime('now','+3 day','+3 hour'),
 6, 5, 88,
 '6 人小局，先到先聊。适合刚来广州、想认识新朋友的人。

【形式】破冰游戏 + 自由聊天，不做推销不卖课
【费用】88 元含一杯精酿或无酒精饮品

仅剩 1 个名额。',
 'published', datetime('now','-4 day'));

-- ---------------- 报名记录 ----------------
INSERT INTO enrollments (event_id, user_id, status, created_at) VALUES
-- 梧桐山：6 人
('e_demo_1', 'u_demo_201', 'joined', datetime('now','-29 hour')),
('e_demo_1', 'u_demo_202', 'joined', datetime('now','-27 hour')),
('e_demo_1', 'u_demo_203', 'joined', datetime('now','-22 hour')),
('e_demo_1', 'u_demo_204', 'joined', datetime('now','-19 hour')),
('e_demo_1', 'u_demo_205', 'joined', datetime('now','-12 hour')),
('e_demo_1', 'u_demo_206', 'joined', datetime('now','-7 hour')),
-- 读书会：3 人（林小野报过又取消了）
('e_demo_2', 'u_demo_202', 'joined',    datetime('now','-60 hour')),
('e_demo_2', 'u_demo_204', 'joined',    datetime('now','-48 hour')),
('e_demo_2', 'u_demo_206', 'joined',    datetime('now','-36 hour')),
('e_demo_2', 'u_demo_me',  'cancelled', datetime('now','-5 hour')),
-- 羽毛球：3 人
('e_demo_3', 'u_demo_201', 'joined', datetime('now','-3 hour')),
('e_demo_3', 'u_demo_203', 'joined', datetime('now','-2 hour')),
('e_demo_3', 'u_demo_205', 'joined', datetime('now','-1 hour')),
-- 陶艺：2 人
('e_demo_4', 'u_demo_202', 'joined', datetime('now','-4 hour')),
('e_demo_4', 'u_demo_206', 'joined', datetime('now','-2 hour')),
-- 桌游（已结束）：2 人
('e_demo_5', 'u_demo_201', 'joined', datetime('now','-6 day')),
('e_demo_5', 'u_demo_203', 'joined', datetime('now','-6 day')),
-- 公益：3 人
('e_demo_6', 'u_demo_204', 'joined', datetime('now','-1 day')),
('e_demo_6', 'u_demo_205', 'joined', datetime('now','-1 day')),
('e_demo_6', 'u_demo_206', 'joined', datetime('now','-12 hour')),
-- 小酒馆：5 人（几乎满员）
('e_demo_7', 'u_demo_201', 'joined', datetime('now','-20 hour')),
('e_demo_7', 'u_demo_202', 'joined', datetime('now','-18 hour')),
('e_demo_7', 'u_demo_203', 'joined', datetime('now','-15 hour')),
('e_demo_7', 'u_demo_204', 'joined', datetime('now','-10 hour')),
('e_demo_7', 'u_demo_205', 'joined', datetime('now','-6 hour'));
