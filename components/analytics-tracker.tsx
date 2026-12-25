"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getAnalyticsSessionId, sendAnalyticsPayload } from "@/lib/analytics";

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  // Self-hosted pageview mirror deferred to idle time so it never delays LCP/hydration
  useEffect(() => {
    if (!pathname || lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;

    const send = () => {
      sendAnalyticsPayload({
        kind: "event",
        sessionId: getAnalyticsSessionId(),
        eventType: "pageview",
        path: pathname,
        referrer:
          typeof document !== "undefined" ? document.referrer || null : null,
      });
    };

    const ric = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;

    if (ric) {
      const id = ric(send, { timeout: 2500 });
      return () => {
        (
          window as unknown as { cancelIdleCallback?: (id: number) => void }
        ).cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(send, 800);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Capture real Core Web Vitals (same metrics Vercel Speed Insights tracks)
  useReportWebVitals((metric) => {
    const allowed = ["LCP", "INP", "CLS", "FCP", "TTFB", "FID"];
    if (!allowed.includes(metric.name)) return;

    sendAnalyticsPayload({
      kind: "vital",
      sessionId: getAnalyticsSessionId(),
      metricName: metric.name === "FID" ? "INP" : metric.name,
      value: Number(metric.value.toFixed(metric.name === "CLS" ? 4 : 1)),
      rating: metric.rating || null,
      path: typeof window !== "undefined" ? window.location.pathname || "/" : "/",
    });
  });

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
