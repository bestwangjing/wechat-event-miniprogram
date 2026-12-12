-- ============================================================
-- 趣聚 · 演示数据
-- 用法：mysql -u root -p quju < sql/seed.sql
-- 注意：会清空三张业务表，只在开发环境执行
-- ============================================================

USE `quju`;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `enrollments`;
TRUNCATE TABLE `events`;
TRUNCATE TABLE `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------- 用户 ----------------
INSERT INTO `users` (`id`, `openid`, `nickname`, `avatar`, `created_at`) VALUES
('u_demo_me',   'seed_me',   '林小野',        '', NOW() - INTERVAL 30 DAY),
('u_demo_101',  'seed_101',  '周末骑行club',  '', NOW() - INTERVAL 60 DAY),
('u_demo_102',  'seed_102',  '阿May',         '', NOW() - INTERVAL 45 DAY),
('u_demo_103',  'seed_103',  '城市读书会',    '', NOW() - INTERVAL 90 DAY),
('u_demo_104',  'seed_104',  '老陈',          '', NOW() - INTERVAL 40 DAY),
('u_demo_105',  'seed_105',  '手作小讲堂',    '', NOW() - INTERVAL 35 DAY),
('u_demo_201',  'seed_201',  '陈默',          '', NOW() - INTERVAL 20 DAY),
('u_demo_202',  'seed_202',  '苏晴',          '', NOW() - INTERVAL 18 DAY),
('u_demo_203',  'seed_203',  '王浩',          '', NOW() - INTERVAL 15 DAY),
('u_demo_204',  'seed_204',  '李念',          '', NOW() - INTERVAL 12 DAY),
('u_demo_205',  'seed_205',  '周舟',          '', NOW() - INTERVAL 9 DAY),
('u_demo_206',  'seed_206',  '方糖',          '', NOW() - INTERVAL 6 DAY);

-- ---------------- 活动 ----------------
INSERT INTO `events`
(`id`, `host_id`, `title`, `cover`, `category`, `location_name`, `address`,
 `start_time`, `end_time`, `capacity`, `joined_count`, `fee`, `description`, `status`, `created_at`) VALUES

('e_demo_1', 'u_demo_101', '梧桐山日出徒步 · 周末轻装登顶',
 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=750&h=420&fit=crop',
 'outdoor', '深圳 · 梧桐山北门集合', '罗湖区梧桐山北大门停车场',
 NOW() + INTERVAL 2 DAY, NOW() + INTERVAL 2 DAY + INTERVAL 6 H,
 20, 6, 0,
 '周六清晨出发，走经典北门—大梧桐顶线路，全程约 5 小时，路上看日出、拍云海。\n\n【强度】中等，需一定体力\n【装备】登山鞋、1.5L 水、头灯、保暖外套\n【费用】AA 制，交通自理\n\n温馨提示：山顶风大，记得带件防风衣。下雨自动取消，会在群里通知。',
 'published', NOW() - INTERVAL 3 DAY),

('e_demo_2', 'u_demo_103', '城市读书会 | 《置身事内》共读第 6 期',
 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=750&h=420&fit=crop',
 'study', '深圳 · 南山区 · 万象天地言几又', '南山区深南大道 9668 号 L3',
 NOW() + INTERVAL 4 DAY, NOW() + INTERVAL 4 DAY + INTERVAL 3 H,
 12, 3, 39,
 '本期共读《置身事内》第五、六章，讨论地方政府的土地财政逻辑。\n\n【流程】\n19:00-19:30 自由交流\n19:30-20:30 领读 + 讨论\n20:30-21:00 自由分享与选书\n\n【费用】39 元，含场地和饮品一杯\n\n提前读完章节参加体验更好，没读完也欢迎来听。',
 'published', NOW() - INTERVAL 5 DAY),

('e_demo_3', 'u_demo_104', '周三晚 · 羽毛球双打约球（中级场）',
 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=750&h=420&fit=crop',
 'sports', '深圳 · 福田体育公园羽毛球馆 3 号场', '福田区笋岗西路',
 NOW() + INTERVAL 1 DAY, NOW() + INTERVAL 1 DAY + INTERVAL 2 H,
 8, 3, 45,
 '固定周三晚约球，中级双打，需要有基本球感和跑位意识。\n\n场地费 180 / 4 小时，按人头均摊，现场转账。\n用球统一提供，球拍自带。\n\n人数不满 6 人自动取消。',
 'published', NOW() - INTERVAL 2 DAY),

('e_demo_4', 'u_demo_105', '零基础陶艺体验 | 手捏一只马克杯',
 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=750&h=420&fit=crop',
 'art', '深圳 · 华侨城创意园 手作小讲堂', '南山区恩平街 5 号 A2-102',
 NOW() + INTERVAL 3 DAY, NOW() + INTERVAL 3 DAY + INTERVAL 3 H,
 10, 2, 128,
 '3 小时手捏一只专属马克杯，从揉泥到成型全部自己动手。\n\n【含】陶泥、工具、烧制、上釉（作品两周后可取或邮寄）\n【适合】零基础，老师全程带\n\n穿不怕脏的衣服来就行，围裙我们会提供。',
 'published', NOW() - INTERVAL 1 DAY),

('e_demo_5', 'u_demo_102', '周末桌游局 · 狼人杀 + 阿瓦隆',
 'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=750&h=420&fit=crop',
 'game', '广州 · 天河区 谜之屋桌游吧', '天河路 208 号 5 楼',
 NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 4 H,
 16, 2, 68,
 '老玩家局，会带新人。狼人杀打到 12 点，之后可续摊。\n\n已结束活动，用于展示「已结束」状态。',
 'published', NOW() - INTERVAL 9 DAY),

('e_demo_6', 'u_demo_101', '海珠湖净滩捡跑 · 公益第 3 期',
 'https://images.unsplash.com/photo-1567095761054-7a02e69e5c43?w=750&h=420&fit=crop',
 'volunteer', '广州 · 海珠湖公园南门', '海珠区新滘中路 168 号',
 NOW() + INTERVAL 5 DAY, NOW() + INTERVAL 5 DAY + INTERVAL 3 H,
 30, 3, 0,
 '捡跑 + 净滩，沿湖 5 公里清理垃圾，同时完成一次轻松跑。\n\n提供：手套、垃圾袋、饮用水\n累计志愿时长 3 小时，可开具证明\n\n欢迎带小朋友一起参加（需家长陪同）。',
 'published', NOW() - INTERVAL 2 DAY);

-- ---------------- 报名记录 ----------------
INSERT INTO `enrollments` (`event_id`, `user_id`, `status`, `created_at`) VALUES
-- 梧桐山：6 人
('e_demo_1', 'u_demo_201', 'joined', NOW() - INTERVAL 29 H),
('e_demo_1', 'u_demo_202', 'joined', NOW() - INTERVAL 27 H),
('e_demo_1', 'u_demo_203', 'joined', NOW() - INTERVAL 22 H),
('e_demo_1', 'u_demo_204', 'joined', NOW() - INTERVAL 19 H),
('e_demo_1', 'u_demo_205', 'joined', NOW() - INTERVAL 12 H),
('e_demo_1', 'u_demo_206', 'joined', NOW() - INTERVAL 7 H),
-- 读书会：3 人
('e_demo_2', 'u_demo_202', 'joined', NOW() - INTERVAL 60 H),
('e_demo_2', 'u_demo_204', 'joined', NOW() - INTERVAL 48 H),
('e_demo_2', 'u_demo_206', 'joined', NOW() - INTERVAL 36 H),
-- 羽毛球：3 人
('e_demo_3', 'u_demo_201', 'joined', NOW() - INTERVAL 3 H),
('e_demo_3', 'u_demo_203', 'joined', NOW() - INTERVAL 2 H),
('e_demo_3', 'u_demo_205', 'joined', NOW() - INTERVAL 1 H),
-- 陶艺：2 人
('e_demo_4', 'u_demo_202', 'joined', NOW() - INTERVAL 4 H),
('e_demo_4', 'u_demo_206', 'joined', NOW() - INTERVAL 2 H),
-- 桌游（已结束）：2 人
('e_demo_5', 'u_demo_201', 'joined', NOW() - INTERVAL 6 DAY),
('e_demo_5', 'u_demo_203', 'joined', NOW() - INTERVAL 6 DAY),
-- 公益：3 人
('e_demo_6', 'u_demo_204', 'joined', NOW() - INTERVAL 1 DAY),
('e_demo_6', 'u_demo_205', 'joined', NOW() - INTERVAL 1 DAY),
('e_demo_6', 'u_demo_206', 'joined', NOW() - INTERVAL 12 H),
-- 演示「取消报名」状态：林小野报过读书会又取消了
('e_demo_2', 'u_demo_me', 'cancelled', NOW() - INTERVAL 5 H);
