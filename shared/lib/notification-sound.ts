"use client";

/** Short chime for new notifications / chat messages (public/sounds/notification.wav). */
const SOUND_URL = "/sounds/notification.wav";
const MUTE_KEY = "mlf:sound-muted";
const LAST_PLAYED_KEY = "mlf:sound-last-played";
/** Across all open tabs, play at most once in this window. */
const MIN_GAP_MS = 2_000;

let audio: HTMLAudioElement | null = null;

export function isNotificationSoundMuted(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setNotificationSoundMuted(muted: boolean) {
  try {
    if (muted) window.localStorage.setItem(MUTE_KEY, "1");
    else window.localStorage.removeItem(MUTE_KEY);
  } catch {
    /* ignore */
  }
}

export function playNotificationSound(options: { force?: boolean } = {}) {
  if (typeof window === "undefined") return;
  if (!options.force && isNotificationSoundMuted()) return;

  // Several tabs (and the bell + chat badge) can notice the same event; play once.
  const now = Date.now();
  try {
    const last = Number(window.localStorage.getItem(LAST_PLAYED_KEY) || 0);
    if (!options.force && now - last < MIN_GAP_MS) return;
    window.localStorage.setItem(LAST_PLAYED_KEY, String(now));
  } catch {
    /* ignore */
  }

  try {
    audio ??= new Audio(SOUND_URL);
    audio.volume = 0.6;
    audio.currentTime = 0;
    // Browsers block sound until the user has clicked the page once; ignore that.
    void audio.play().catch(() => undefined);
  } catch {
    /* ignore */
  }
}
