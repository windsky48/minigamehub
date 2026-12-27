"use client";

import { connectGame } from "@/lib/gameBridge";
import Exchange from "./Exchange";
import PersonalGame from "./PersonalGame";
import Favorite from "./Favorite";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = { slug: string; title: string };

export default function GameFrame({ slug, title }: Props) {
  const panel = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const game = frame.current;
    if (!game || !["color-pairs","star-dodge","ward-zero","skyports"].includes(slug)) return;
    const disconnect = connectGame(game, slug, setSaveStatus);
    game.src = "/games/"+slug+"/index.html"+(slug==="star-dodge"?"#hub":"");
    return disconnect;
  }, [slug]);
  const [saveStatus,setSaveStatus]=useState("");
  useEffect(() => {
    if (slug !== "star-dodge") return;
    const game = frame.current;
    const controller = new AbortController();
    // 沙箱内没有同源权限。兼容 iframe 在 React 水合前已加载完毕的情况。
    const config = fetch("/games/star-dodge/game.json", {
      cache: "no-cache", signal: controller.signal,
    }).then(response => response.ok ? response.json() : null).catch(() => null);
    const send = async () => {
      const data = await config;
      if (!controller.signal.aborted) {
        game?.contentWindow?.postMessage({ type: "star-dodge-config", config: data }, "*");
      }
    };
    game?.addEventListener("load", send);
    void send();
    return () => {
      controller.abort();
      game?.removeEventListener("load", send);
    };
  }, [slug]);

  const [native, setNative] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const fullscreen = native || expanded;

  useEffect(() => {
    // 用户按 Esc 或通过系统控件退出时，同步按钮状态。
    const sync = () => {
      const active = document.fullscreenElement === panel.current;
      setNative(active);
      if (active) setExpanded(false);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);

  async function toggleFullscreen() {
    if (expanded) return setExpanded(false);
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => setNative(!!document.fullscreenElement));
      return;
    }
    if (!panel.current) return;
    // 部分内嵌浏览器会一直挂起全屏请求，先提供可立即退出的窗口模式。
    setExpanded(true);
    try {
      // 连同工具栏一起全屏，移动设备也能点按退出。
      await panel.current.requestFullscreen();
    } catch {
      // 浏览器不支持原生全屏或拒绝请求时，改为铺满当前窗口。
      return;
    }
  }

  return (
    <section
      ref={panel}
      aria-label={`${title}游玩区`}
      className={`flex flex-col overflow-hidden bg-ink text-white ${
        expanded ? "fixed inset-0 z-50 h-dvh" : native ? "h-full w-full" : "rounded-2xl shadow-lg"
      }`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-2 text-sm font-bold">
        <Link href="/#games" className="py-2 hover:text-lime-pop">← 返回列表</Link>
        <span role="status">{saveStatus}</span>
        {(slug==="pixel-nightwatch" || slug==="star-dodge") && <Exchange key={slug} game={slug} frame={frame} />}
        <Favorite key={slug} game={slug} />
        <button
          type="button"
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
          className="cursor-pointer rounded-full bg-lime-pop px-5 py-2 text-ink hover:bg-white"
        >
          {fullscreen ? "退出全屏" : "全屏"}
        </button>
      </div>
      <PersonalGame key={slug} game={slug} />
      <iframe
        title={`${title}游戏`}
        src={["star-dodge","color-pairs","ward-zero","skyports"].includes(slug) ? undefined : `/games/${slug}/index.html`}
        ref={frame}
        loading="lazy"
        // 仅此受信任的 Vite 游戏需要同源权限，否则模块请求的来源为 null。
        sandbox={slug === "skyports" ? "allow-scripts allow-same-origin allow-modals" : ["pixel-nightwatch", "optical-illusion", "cat-closet"].includes(slug) ? "allow-scripts allow-same-origin" : "allow-scripts"}
        allow="autoplay; fullscreen"
        className={`w-full border-0 ${fullscreen ? "min-h-0 flex-1" : "h-[70dvh] min-h-[32rem] max-h-[52rem]"}`}
      />
    </section>
  );
}

