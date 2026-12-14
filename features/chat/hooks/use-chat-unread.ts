"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { CHAT_CHANGED_EVENT } from "@/features/chat/lib/types";
import { playNotificationSound } from "@/shared/lib/notification-sound";

const POLL_MS = 30_000;

/** Total unread chat messages — polls, and refreshes on focus / chat events. */
export function useChatUnread(enabled: boolean) {
  const [count, setCount] = useState(0);
  const inFlight = useRef(false);
  const again = useRef(false);
  /** null until the first fetch, so opening the app does not chime. */
  const lastCount = useRef<number | null>(null);

  // One request at a time; a refresh asked for meanwhile (e.g. right after
  // reading a chat) runs once more when the current one finishes.
  const refresh = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    if (inFlight.current) {
      again.current = true;
      return;
    }
    inFlight.current = true;
    try {
      do {
        again.current = false;
        const { ok, data } = await apiFetch<{ count: number }>(
          "/api/chat/unread-count"
        );
        if (ok && typeof data?.count === "number") {
          if (lastCount.current !== null && data.count > lastCount.current) {
            playNotificationSound();
          }
          lastCount.current = data.count;
          setCount(data.count);
        }
      } while (again.current);
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    window.addEventListener(CHAT_CHANGED_EVENT, onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(CHAT_CHANGED_EVENT, onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [enabled, refresh]);

  return enabled ? count : 0;
}
