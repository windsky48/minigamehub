import {useEffect, useRef, useState, type RefObject} from "react";

type LandscapeOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};

export function useGameFullscreen(panel: RefObject<HTMLElement | null>) {
  const wantsFullscreen = useRef(false);
  const lockedOrientation = useRef<LandscapeOrientation | null>(null);
  const [native, setNative] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const fullscreen = native || expanded;

  useEffect(() => {
    // 用户按 Esc 或通过系统控件退出时，同步按钮状态。
    const sync = () => {
      const active = document.fullscreenElement === panel.current;
      setNative(active);
      if (active) {
        if (wantsFullscreen.current) setExpanded(false);
        else void document.exitFullscreen().catch(() => {});
      } else if (lockedOrientation.current) {
        lockedOrientation.current.unlock?.();
        lockedOrientation.current = null;
      }
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      wantsFullscreen.current = false;
      lockedOrientation.current?.unlock?.();
      lockedOrientation.current = null;
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        wantsFullscreen.current = false;
        setExpanded(false);
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);

  async function toggleFullscreen() {
    const playArea = panel.current;
    if (!playArea) return;
    if (fullscreen) {
      wantsFullscreen.current = false;
      setExpanded(false);
      if (document.fullscreenElement === playArea) {
        await document.exitFullscreen().catch(() => setNative(document.fullscreenElement === playArea));
      }
      return;
    }
    wantsFullscreen.current = true;
    setExpanded(true);
    try {
      await playArea.requestFullscreen();
      const orientation = screen.orientation as LandscapeOrientation | undefined;
      if (!wantsFullscreen.current || document.fullscreenElement !== playArea || !orientation?.lock) return;
      await orientation.lock("landscape");
      if (wantsFullscreen.current && document.fullscreenElement === playArea) {
        lockedOrientation.current = orientation;
      } else {
        orientation.unlock?.();
      }
    } catch {
      // 不支持全屏或方向锁定时，用户仍可手动旋转设备。
    }
  }

  return {native, expanded, fullscreen, toggleFullscreen};
}
