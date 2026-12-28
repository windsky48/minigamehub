"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function Account() {
  const [player, setPlayer] = useState<{ name: string; admin?: boolean } | null>();
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin", signal });
      if (!response.ok) throw Error("会话请求失败");
      const session = await response.json();
      if (session !== null && typeof session?.name !== "string") throw Error("会话格式错误");
      if (!signal?.aborted) {
        setPlayer(session);
        setFailed(false);
      }
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const update = () => { void refresh(controller.signal); };
    update();
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
    };
  }, [refresh]);

  if (failed) return <button onClick={() => void refresh()}>账号状态读取失败，重试</button>;
  if (player === undefined) return <span role="status">正在读取账号…</span>;
  if (player) return (
    <form action="/api/auth/logout" method="post" className="flex items-center gap-3">
      {player.admin && <Link href="/admin-games">管理员游戏中心</Link>}
      <span>{player.name}</span><button>退出登录</button>
    </form>
  );
  return <button className="rounded-full bg-ink px-4 py-2 font-bold text-white" onClick={() => location.assign("/api/auth/login?returnTo=" + encodeURIComponent(location.pathname + location.search + location.hash))}>登录</button>;
}
