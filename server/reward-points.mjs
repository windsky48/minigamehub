export async function rewardRequest(env, path, body) {
  const url = new URL('/api/' + path, env.POINTS_API_BASE);
  if (url.protocol !== 'https:' || !env.WEBSITE_API_SECRET) throw Error('Invalid points configuration');
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + env.WEBSITE_API_SECRET, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(6000)
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw Error('Points service unavailable');
  return result.data;
}

export async function rewardBalance(env, id) {
  if (!env.POINTS_API_BASE && !env.WEBSITE_API_SECRET) return {points:0};
  const data = await rewardRequest(env,'points?userId=' + encodeURIComponent(id));
  if (data.userId !== id || typeof data.bound !== 'boolean' || !Number.isSafeInteger(data.points) || data.points < 0)
    throw Error('Invalid reward balance');
  return {points:data.points, bound:data.bound};
}
