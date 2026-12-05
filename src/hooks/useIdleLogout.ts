"use client";

import { useEffect, useRef } from "react";

const DEFAULT_IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
const DEFAULT_VERIFY_INTERVAL_MS = 60 * 1000; // Check single-device session every 60s
const STORAGE_KEY = "wearfolio_admin_last_active";

export function useIdleLogout(
  idleLimitMs = DEFAULT_IDLE_LIMIT_MS,
  verifyIntervalMs = DEFAULT_VERIFY_INTERVAL_MS
) {
  const lastActivityRef = useRef<number>(Date.now());
  const lastVerifyRef = useRef<number>(Date.now());
  const loggingOutRef = useRef<boolean>(false);

  useEffect(() => {
    const redirectToLogin = async (reason: "idle" | "replaced") => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      if (reason === "idle") {
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } catch {}
      }
      window.location.assign(`/admin/login?reason=${reason}`);
    };

    const verifySession = () => {
      if (loggingOutRef.current) return;
      lastVerifyRef.current = Date.now();
      fetch("/api/auth/refresh", { method: "POST" })
        .then(async (res) => {
          if (res.status === 401) {
            const json = await res.json().catch(() => null);
            const reason = json?.errorCode === "SESSION_REPLACED" ? "replaced" : "idle";
            redirectToLogin(reason);
          }
        })
        .catch(() => {});
    };

    const markActive = () => {
      if (loggingOutRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      try {
        localStorage.setItem(STORAGE_KEY, String(now));
      } catch {}

      if (now - lastVerifyRef.current >= verifyIntervalMs) {
        verifySession();
      }
    };

    const checkIdleAndSession = () => {
      let lastActive = lastActivityRef.current;
      try {
        const stored = Number(localStorage.getItem(STORAGE_KEY));
        if (Number.isFinite(stored) && stored > lastActive) {
          lastActive = stored;
          lastActivityRef.current = stored;
        }
      } catch {}

      if (Date.now() - lastActive >= idleLimitMs) {
        redirectToLogin("idle");
        return;
      }

      if (Date.now() - lastVerifyRef.current >= verifyIntervalMs) {
        verifySession();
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
      if (document.visibilityState === "visible") {
        checkIdleAndSession();
        verifySession();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const intervalId = window.setInterval(checkIdleAndSession, 30_000);
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(intervalId);
    };
  }, [idleLimitMs, verifyIntervalMs]);
}
