export function challengeDay(time = Date.now()) {
  return new Date(time + 8 * 3600000).toISOString().slice(0, 10);
}

export function dailyBoard(day) {
  let seed = Number(day.replaceAll('-', ''));
  const cards = [...'🍒🌙🍋🐟🍇🌸🍒🌙🍋🐟🍇🌸'];
  for (let i = cards.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function solved(day, moves) {
  if (!Array.isArray(moves) || moves.length > 200 || moves.length % 2) return false;
  const cards = dailyBoard(day);
  const matched = new Set();
  for (let i = 0; i < moves.length; i += 2) {
    const a = moves[i], b = moves[i+1];
    if (![a,b].every(n => Number.isInteger(n) && n >= 0 && n < cards.length && !matched.has(n)) || a === b) return false;
    if (cards[a] === cards[b]) { matched.add(a); matched.add(b); }
  }
  return matched.size === cards.length;
}
export const DAILY_POINTS = 10;
