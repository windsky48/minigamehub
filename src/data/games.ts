export type GameMeta = Readonly<{
  slug: string;
  title: string;
  description: string;
  cover: string;
  tags: readonly string[];
  author: string;
  createdAt: string; // YYYY-MM-DD
  status: "draft" | "published";
}>;

// slug 与 public/games 下的目录名一致，且必须唯一。
export const games: readonly GameMeta[] = [
  {
    slug: "midnight-verdict",
    title: "零点审判",
    description: "观察能量芯余量，亲手操作裁决器与十种道具，在三轮审判中击败面具审判官。",
    cover: "/games/midnight-verdict/cover.svg",
    tags: ["3D", "策略", "回合制"],
    author: "MiniGameHub",
    createdAt: "2026-12-28",
    status: "published",
  },
  {
    slug: "midnight-band",
    title: "午夜频段",
    description: "与失控电台轮流分配未知信号，扫描干扰、积攒电量，抢先切断对方的连接。",
    cover: "/games/midnight-band/cover.svg",
    tags: ["策略", "回合制"],
    author: "MiniGameHub",
    createdAt: "2026-12-28",
    status: "published",
  },
  {
    slug: "snake",
    title: "贪吃蛇",
    description: "与人机蛇一起穿行林地，自由转向收集浆果，每吃五颗加速一次。",
    cover: "/games/snake/cover.svg",
    tags: ["街机", "反应"],
    author: "MiniGameHub",
    createdAt: "2026-12-28",
    status: "published",
  },
  {
    slug: "skyports",
    title: "浮空航纪 · 星海诸港",
    description: "发展村庄、研究科技，带兵攻占敌方主城，或在限定回合内争夺声望。支持双人联机。",
    cover: "/games/skyports/cover.png",
    tags: ["策略", "回合制"],
    author: "MiniGameHub",
    createdAt: "2026-12-27",
    status: "published",
  },
  {
    slug: "ward-zero",
    title: "暗域迷宫",
    description: "穿过五座第一人称迷宫，搜查房间，收集钥匙或碎片，找到绿灯下的出口。",
    cover: "/games/ward-zero/cover.png",
    tags: ["恐怖", "3D迷宫"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "dawn-route",
    title: "黎明疏运线",
    description: "派遣救援队抵御尸潮，保护指挥车，拆除路障，打通十站疏运线路。",
    cover: "/games/dawn-route/stage0.png",
    tags: ["策略", "像素"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "cat-closet",
    title: "猫咪试衣间",
    description: "挑选头饰、服装和配件，调整猫咪的毛色与斑点，保存喜欢的造型。",
    cover: "/games/cat-closet/orange-tabby.jpg",
    tags: ["休闲", "换装"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "optical-illusion",
    title: "眼见为虚",
    description: "限时挑战八道观察题，比较图形大小和颜色，识破文字陷阱。",
    cover: "/games/optical-illusion/cover.svg",
    tags: ["益智", "观察"],
    author: "MiniGameHub",
    createdAt: "2026-12-23",
    status: "published",
  },
  {
    slug: "star-dodge",
    title: "星际闪避",
    description: "驾驶自动射击的飞船迎战陨石与敌舰，收集十种补给，在补给站花星币强化飞船，每十关挑战首领。",
    cover: "/games/star-dodge/cover.webp",
    tags: ["街机", "反应"],
    author: "MiniGameHub",
    createdAt: "2026-12-17",
    status: "published",
  },
  {
    slug: "star-match",
    title: "星石消消乐",
    description: "交换相邻星石，利用连锁消除，在 20 步内收集 24 颗星星。",
    cover: "/games/star-match/cover.png",
    tags: ["益智", "消除"],
    author: "MiniGameHub",
    createdAt: "2026-12-27",
    status: "published",
  },
  {
    slug: "color-pairs",
    title: "彩色配对",
    description: "在倒计时结束前翻出所有相同图案，挑战用更少的步数逐关通关。",
    cover: "/games/color-pairs/cover.webp",
    tags: ["益智", "记忆"],
    author: "MiniGameHub",
    createdAt: "2026-12-16",
    status: "published",
  },
  {
    slug: "slot-machine",
    title: "星光老虎机",
    description: "点击摇杆或按空格键旋转滚轮。两个图案相同可得 1 枚虚拟金币，三个相同奖励更高。",
    cover: "/games/slot-machine/cover.webp",
    tags: ["街机", "运气"],
    author: "MiniGameHub",
    createdAt: "2026-12-17",
    status: "published",
  },
  {
    slug: "pixel-nightwatch",
    title: "像素守夜人",
    description: "升级装备，抵御一波波敌人，闯过关卡，再试试每日挑战和无尽模式。",
    cover: "/games/pixel-nightwatch/cover.webp",
    tags: ["塔防", "策略"],
    author: "MiniGameHub",
    createdAt: "2026-12-22",
    status: "published",
  },
  {
    slug: "beat-hop",
    title: "节拍跳跃",
    description: "跟随节拍起跳，跨过沿途的障碍。",
    cover: "/games/beat-hop/cover.webp",
    tags: ["反应", "音乐"],
    author: "MiniGameHub",
    createdAt: "2026-12-15",
    status: "draft",
  },
];




