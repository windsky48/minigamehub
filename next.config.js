/** @type {import("next").NextConfig} */
const config = {
  // 避免开发服务器自动写入项目规则文件。
  agentRules: false,
  experimental: { agentUpgrade: false },
  output: "export",
  // 详情页导出为 slug.html，给独立游戏保留 slug/index.html。
  trailingSlash: false,
  // 静态托管环境没有图片优化服务。
  images: { unoptimized: true },
};

module.exports = config;
