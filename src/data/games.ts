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
    slug: "skyports",
    title: "浮空航纪 · 星海诸港",
    description: "探索浮空群岛，经营港口，与电脑或好友轮流争夺群岛控制权。",
    cover: "/games/skyports/cover.png",
    tags: ["策略", "回合制"],
    author: "MiniGameHub",
    createdAt: "2026-12-27",
    status: "published",
  },
  {
    slug: "ward-zero",
    title: "暗域迷宫",
    description: "举起手电，穿过地下病区、泵站、矿井、冷库与地铁，寻找五座迷宫的出口。",
    cover: "/games/ward-zero/cover.png",
    tags: ["恐怖", "3D迷宫"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "dawn-route",
    title: "黎明疏运线",
    description: "派遣近战队员守住指挥车，拆除路障，打通十站疏运线路。",
    cover: "/games/dawn-route/stage0.png",
    tags: ["策略", "像素"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "cat-closet",
    title: "猫咪试衣间",
    description: "挑选头饰、服装和配件，为猫咪搭配出门造型。",
    cover: "/games/cat-closet/orange-tabby.jpg",
    tags: ["休闲", "换装"],
    author: "MiniGameHub",
    createdAt: "2026-12-26",
    status: "published",
  },
  {
    slug: "optical-illusion",
    title: "眼见为虚",
    description: "观察容易误导你的图片和文字，破解八道视觉错觉谜题。",
    cover: "/games/optical-illusion/cover.svg",
    tags: ["益智", "观察"],
    author: "MiniGameHub",
    createdAt: "2026-12-23",
    status: "published",
  },
  {
    slug: "star-dodge",
    title: "星际闪避",
    description: "闪避陨石，拾取七种补给，逐关升级火力，挑战每五关的双倍耐久陨石带。",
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
    description: "翻开卡片，用尽可能少的步数找出所有相同图案。",
    cover: "/games/color-pairs/cover.webp",
    tags: ["益智", "记忆"],
    author: "MiniGameHub",
    createdAt: "2026-12-16",
    status: "published",
  },
  {
    slug: "slot-machine",
    title: "星光老虎机",
    description: "点击摇杆或按空格键转动滚轮，凑齐三个相同图案赢取虚拟金币。",
    cover: "/games/slot-machine/cover.webp",
    tags: ["街机", "运气"],
    author: "MiniGameHub",
    createdAt: "2026-12-17",
    status: "published",
  },
  {
    slug: "pixel-nightwatch",
    title: "像素守夜人",
    description: "像素风塔防，去付费版，装备升级、每日挑战、无尽模式。",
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




