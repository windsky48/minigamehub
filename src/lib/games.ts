import { games, type GameMeta } from "@/data/games";

// 保持注册顺序，包含草稿。
export function getAllGames(): readonly GameMeta[] {
  return games;
}

export function getPublishedGames(): readonly GameMeta[] {
  return games.filter((game) => game.status === "published");
}

// 公开查询默认隐藏草稿，内部预览可显式传入全部游戏。
export function getGameBySlug(
  slug: string,
  source: readonly GameMeta[] = getPublishedGames(),
): GameMeta | undefined {
  return source.find((game) => game.slug === slug);
}

// 按标签首次出现的顺序去重。
export function getAllTags(
  source: readonly GameMeta[] = getPublishedGames(),
): string[] {
  return [...new Set(source.flatMap((game) => game.tags))];
}
