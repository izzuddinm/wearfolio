"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
const DEFAULT_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const STORAGE_KEY = "wearfolio_admin_last_active";

export function useIdleLogout(
  idleLimitMs = DEFAULT_IDLE_LIMIT_MS,
  refreshIntervalMs = DEFAULT_REFRESH_INTERVAL_MS
) {
  const router = useRouter();
  const lastActivityRef = useRef<number>(Date.now());
  const lastRefreshRef = useRef<number>(Date.now());
  const loggingOutRef = useRef<boolean>(false);

  useEffect(() => {
    const triggerIdleLogout = async () => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {}
      router.replace("/admin/login?reason=idle");
      router.refresh();
    };

    const markActive = () => {
      if (loggingOutRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      try {
        localStorage.setItem(STORAGE_KEY, String(now));
      } catch {}

      if (now - lastRefreshRef.current >= refreshIntervalMs) {
        lastRefreshRef.current = now;
        fetch("/api/auth/refresh", { method: "POST" })
          .then((res) => {
            if (res.status === 401) triggerIdleLogout();
          })
          .catch(() => {});
      }
    };

    const checkIdle = () => {
      let lastActive = lastActivityRef.current;
      try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        if (Number.isFinite(stored) && stored > lastActive) {
          lastActive = stored;
          lastActivityRef.current = stored;
        }
      } catch {}

      if (Date.now() - lastActive >= idleLimitMs) {
        triggerIdleLogout();
      }
    };

    markActive();
    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkIdle();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const intervalId = window.setInterval(checkIdle, 30_000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(intervalId);
    };
  }, [router, idleLimitMs, refreshIntervalMs]);
}
