"use client";

import { track as vercelTrack } from "@vercel/analytics";

let memorySessionId: string | null = null;

export function getAnalyticsSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  if (memorySessionId) return memorySessionId;

  const key = "nes_anon_sid";
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) {
      memorySessionId = existing;
      return existing;
    }
    const created =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, created);
    memorySessionId = created;
    return created;
  } catch {
    memorySessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    return memorySessionId;
  }
}

export function sendAnalyticsPayload(payload: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
    } else {
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Analytics must never interrupt UX
  }
}

export function trackEvent(
  eventType: string,
  metadata?: Record<string, string | number | boolean | null>
) {
  if (typeof window === "undefined") return;

  // Send to Vercel Analytics too
  try {
    vercelTrack(eventType, metadata);
  } catch {
    // ignore outside Vercel runtime
  }

  sendAnalyticsPayload({
    kind: "event",
    sessionId: getAnalyticsSessionId(),
    eventType,
    path: window.location.pathname || "/",
    referrer: document.referrer || null,
    metadata: metadata ?? null,
  });
}
