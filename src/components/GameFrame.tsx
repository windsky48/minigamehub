"use client";

import { useGameFullscreen } from "@/lib/useGameFullscreen";
import { connectGame } from "@/lib/gameBridge";
import {offers} from '../../shared/exchange.mjs';
import Exchange from "./Exchange";
import saveGames from '../../shared/save-games.json';
import Favorite from "./Favorite";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = { slug: string; title: string };

export default function GameFrame({ slug, title }: Props) {
  const panel = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const game = frame.current;
    if (!game || !saveGames.includes(slug)) return;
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

  const {native, expanded, fullscreen, toggleFullscreen} = useGameFullscreen(panel);

  return (
    <section
      ref={panel}
      aria-label={`${title}游玩区`}
      className={`flex flex-col overflow-hidden bg-ink text-white ${
        native ? "h-full w-full" : expanded ? "fixed inset-0 z-50 h-dvh" : "rounded-2xl shadow-lg"
      }`}
      style={fullscreen ? {
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      } : undefined}
    >
      <div className="flex shrink-0 items-center gap-x-3 gap-y-1 px-3 py-1.5 text-sm font-bold max-sm:flex-wrap">
        <Link href="/#games" className="shrink-0 py-1 hover:text-lime-pop">← 返回列表</Link>
        <span role="status" className="empty:hidden">{saveStatus}</span>
        {Object.keys(offers).filter(id=>id.split("/")[0]===slug).map(id=><Exchange key={id} game={id} frame={frame} />)}
        <Favorite key={slug} game={slug} />
        <button
          type="button"
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
          className="ml-auto shrink-0 cursor-pointer rounded-full bg-lime-pop px-3 py-1.5 text-ink hover:bg-white"
        >
          {fullscreen ? "退出全屏" : "横屏全屏"}
        </button>
      </div>
      {fullscreen && <p className="shrink-0 px-3 pb-1 text-xs text-white/80 landscape:hidden [@media(pointer:fine)]:hidden">
        将手机转为横屏以获得更大的游玩区域。
      </p>}
      <iframe
        title={`${title}游戏`}
        src={saveGames.includes(slug) ? undefined : `/games/${slug}/index.html`}
        ref={frame}
        loading="lazy"
        sandbox={slug === "skyports" ? "allow-scripts allow-same-origin allow-modals" : ["pixel-nightwatch", "optical-illusion", "cat-closet", "midnight-verdict", "dawn-route", "ward-zero"].includes(slug) ? "allow-scripts allow-same-origin" : "allow-scripts"}
        allow={slug === "ward-zero" ? "autoplay; fullscreen; microphone 'self'" : "autoplay; fullscreen"}
        className={`w-full border-0 ${fullscreen ? "min-h-0 flex-1" : "h-[70dvh] min-h-[32rem] max-h-[52rem] [@media(orientation:landscape)_and_(max-height:600px)]:min-h-0"}`}
      />
    </section>
  );
}

