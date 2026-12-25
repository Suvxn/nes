import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";

const eventSchema = z.object({
  kind: z.literal("event"),
  sessionId: z.string().min(4).max(80),
  eventType: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9_:-]+$/i),
  path: z.string().max(240).default("/"),
  referrer: z.string().max(500).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});

const vitalSchema = z.object({
  kind: z.literal("vital"),
  sessionId: z.string().min(4).max(80),
  metricName: z.enum(["LCP", "INP", "CLS", "FCP", "TTFB"]),
  value: z.number().finite().min(0).max(120000),
  rating: z.enum(["good", "needs-improvement", "poor"]).nullable().optional(),
  path: z.string().max(240).default("/"),
});

const payloadSchema = z.discriminatedUnion("kind", [eventSchema, vitalSchema]);

function detectClientInfo(userAgent: string): {
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
} {
  const ua = userAgent.toLowerCase();
  let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
  if (/ipad|tablet|playbook|silk/.test(ua)) {
    deviceType = "tablet";
  } else if (/mobi|android|iphone|ipod|blackberry|opera mini/.test(ua)) {
    deviceType = "mobile";
  }

  let browser = "Other";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";
  else if (ua.includes("chrome/")) browser = "Chrome";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("safari/")) browser = "Safari";

  return { deviceType, browser };
}

function cleanReferrer(raw: string | null | undefined, host: string): string | null {
  if (!raw) return null;
  try {
    const refUrl = new URL(raw);
    if (host && refUrl.hostname === host.split(":")[0]) {
      return null; // ignore internal navigation referrers
    }
    return refUrl.hostname;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) {
      return new NextResponse(null, { status: 204 });
    }

    const ua = request.headers.get("user-agent") || "";
    const host = request.headers.get("host") || "";
    const { deviceType, browser } = detectClientInfo(ua);

    const supabase = getSupabaseAdmin();

    if (parsed.data.kind === "event") {
      const { sessionId, eventType, path, referrer, metadata } = parsed.data;
      const safePath = path.startsWith("/") ? path.slice(0, 240) : "/";
      const { error } = await supabase.from("analytics_events").insert({
        session_id: sessionId,
        event_type: eventType.toLowerCase(),
        path: safePath,
        referrer: cleanReferrer(referrer, host),
        device_type: deviceType,
        browser,
        metadata: metadata ?? null,
      });
      if (error && error.code !== "42P01") {
        console.warn("[analytics/track] event insert warning:", error.message);
      }
    } else {
      const { sessionId, metricName, value, rating, path } = parsed.data;
      const safePath = path.startsWith("/") ? path.slice(0, 240) : "/";
      const { error } = await supabase.from("web_vitals").insert({
        session_id: sessionId,
        metric_name: metricName,
        value,
        rating: rating ?? null,
        path: safePath,
        device_type: deviceType,
      });
      if (error && error.code !== "42P01") {
        console.warn("[analytics/track] vital insert warning:", error.message);
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    if (!(err instanceof ConfigError)) {
      console.warn("[analytics/track] error:", err);
    }
    return new NextResponse(null, { status: 204 });
  }
}
