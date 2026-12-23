type Props = {
  gamesPlayed: number;
  minutes: number;
  longestGameMinutes: number;
};

export default function PlayerProgress({gamesPlayed, minutes, longestGameMinutes}: Props) {
  const badges = [
    {name: "初次游玩", rule: "体验 1 款游戏", value: gamesPlayed, goal: 1, unit: "款"},
    {name: "多面玩家", rule: "体验 3 款不同游戏", value: gamesPlayed, goal: 3, unit: "款"},
    {name: "游戏探索家", rule: "体验 5 款不同游戏", value: gamesPlayed, goal: 5, unit: "款"},
    {name: "渐入佳境", rule: "累计游玩 15 分钟", value: minutes, goal: 15, unit: "分钟"},
    {name: "常驻玩家", rule: "累计游玩 1 小时", value: minutes, goal: 60, unit: "分钟"},
    {name: "专注玩家", rule: "在同一款游戏累计游玩 30 分钟", value: longestGameMinutes, goal: 30, unit: "分钟"},
  ];
  const earned = badges.filter(badge => badge.value >= badge.goal).length;
  return (
    <section aria-labelledby="player-level" className="mt-8 rounded-2xl border border-ink/15 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="player-level" className="text-xl font-bold">玩家等级 · Lv. {earned + 1}</h2>
        <span>已获得 {earned} / {badges.length} 枚勋章</span>
      </div>
      <p className="mt-2 text-sm">{earned === badges.length ? "全部勋章已解锁，已达最高等级。" : "再完成下方任一未解锁目标，即可升至 Lv. " + (earned + 2) + "。"}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {badges.map(({name, rule, value, goal, unit}) => {
          const unlocked = value >= goal;
          return <li key={name} className={"rounded-xl border p-4 " + (unlocked ? "border-grape/30 bg-lime-pop/20" : "border-ink/15")}>
            <div className="flex items-center justify-between gap-3">
              <strong>{name}</strong><span className="text-sm">{unlocked ? "已解锁" : "未解锁"}</span>
            </div>
            <p className="mt-1 text-sm">{rule}</p>
            {!unlocked && <p className="mt-2 text-sm font-bold">还差 {goal - value} {unit}</p>}
          </li>;
        })}
      </ul>
    </section>
  );
}
