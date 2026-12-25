import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { attachAuthCookies, getSessionUser, hasAnyRole } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";

const RANGE_MS: Record<string, number | null> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  all: null,
};

function rateVital(
  metric: string,
  value: number
): "good" | "needs-improvement" | "poor" {
  switch (metric) {
    case "LCP":
      return value <= 2500 ? "good" : value <= 4000 ? "needs-improvement" : "poor";
    case "INP":
      return value <= 200 ? "good" : value <= 500 ? "needs-improvement" : "poor";
    case "CLS":
      return value <= 0.1 ? "good" : value <= 0.25 ? "needs-improvement" : "poor";
    case "FCP":
      return value <= 1800 ? "good" : value <= 3000 ? "needs-improvement" : "poor";
    case "TTFB":
      return value <= 800 ? "good" : value <= 1800 ? "needs-improvement" : "poor";
    default:
      return "good";
  }
}

export async function GET(request: NextRequest) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAnyRole(user, ["admin"])) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const rangeParam = request.nextUrl.searchParams.get("range") || "7d";
    const rangeKey = rangeParam in RANGE_MS ? rangeParam : "7d";
    const onlyVitals = request.nextUrl.searchParams.get("only") === "vitals";
    const spanMs = RANGE_MS[rangeKey];
    const sinceIso = spanMs
      ? new Date(Date.now() - spanMs).toISOString()
      : null;

    const supabase = getSupabaseAdmin();

    // Fetch web vitals
    let vitalsQuery = supabase
      .from("web_vitals")
      .select("metric_name, value, rating, path, device_type, created_at")
      .order("created_at", { ascending: false })
      .limit(3000);
    if (sinceIso) vitalsQuery = vitalsQuery.gte("created_at", sinceIso);

    if (onlyVitals) {
      const vitalsRes = await vitalsQuery;
      const missingTables = vitalsRes.error?.code === "42P01";
      const vitals = vitalsRes.error ? [] : vitalsRes.data ?? [];
      const metricNames = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
      const vitalsSummary = metricNames.map((name) => {
        const samples = vitals.filter((v) => v.metric_name === name);
        if (samples.length === 0) {
          return {
            name,
            avg: null as number | null,
            p75: null as number | null,
            count: 0,
            rating: null as "good" | "needs-improvement" | "poor" | null,
          };
        }
        const sorted = samples.map((s) => Number(s.value)).sort((a, b) => a - b);
        const sum = sorted.reduce((acc, v) => acc + v, 0);
        const avg = sum / sorted.length;
        const p75Idx = Math.min(
          sorted.length - 1,
          Math.floor(sorted.length * 0.75)
        );
        const p75 = sorted[p75Idx];
        return {
          name,
          avg: Number(avg.toFixed(name === "CLS" ? 3 : 0)),
          p75: Number(p75.toFixed(name === "CLS" ? 3 : 0)),
          count: sorted.length,
          rating: rateVital(name, p75),
        };
      });

      const response = NextResponse.json(
        {
          range: rangeKey,
          missingTables,
          tableError: missingTables
            ? "Analytics tables not found yet. Run the analytics SQL section in supabase/schema.sql to enable live in-portal analytics & Web Vitals."
            : vitalsRes.error?.message || null,
          vitals: vitalsSummary,
          vitalsUpdatedAt: new Date().toISOString(),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
      if (refreshed) attachAuthCookies(response, user);
      return response;
    }

    // Fetch analytics events
    let eventsQuery = supabase
      .from("analytics_events")
      .select("event_type, session_id, path, referrer, device_type, browser, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (sinceIso) eventsQuery = eventsQuery.gte("created_at", sinceIso);

    // Live DB counts for funnel accuracy
    const usersQuery = supabase.from("users").select("id, created_at");
    const regsQuery = supabase.from("registrations").select("id, status, created_at");

    const [eventsRes, vitalsRes, usersRes, regsRes] = await Promise.all([
      eventsQuery,
      vitalsQuery,
      usersQuery,
      regsQuery,
    ]);

    const missingTables =
      eventsRes.error?.code === "42P01" || vitalsRes.error?.code === "42P01";

    const events = eventsRes.error ? [] : eventsRes.data ?? [];
    const vitals = vitalsRes.error ? [] : vitalsRes.data ?? [];
    const users = usersRes.data ?? [];
    const regs = regsRes.data ?? [];

    const pageviews = events.filter((e) => e.event_type === "pageview");
    const uniqueSessions = new Set(events.map((e) => e.session_id)).size;

    // Top pages & referrers
    const pageCounts = new Map<string, number>();
    const refCounts = new Map<string, number>();
    const deviceCounts: Record<string, number> = {
      desktop: 0,
      mobile: 0,
      tablet: 0,
    };
    const browserCounts = new Map<string, number>();
    const timelineCounts = new Map<string, number>();

    for (const pv of pageviews) {
      pageCounts.set(pv.path, (pageCounts.get(pv.path) ?? 0) + 1);
      const ref = pv.referrer || "Direct / None";
      refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
      deviceCounts[pv.device_type] = (deviceCounts[pv.device_type] ?? 0) + 1;
      const br = pv.browser || "Other";
      browserCounts.set(br, (browserCounts.get(br) ?? 0) + 1);

      const dateObj = new Date(pv.created_at);
      const bucket =
        rangeKey === "24h"
          ? `${dateObj.getHours().toString().padStart(2, "0")}:00`
          : dateObj.toISOString().slice(0, 10);
      timelineCounts.set(bucket, (timelineCounts.get(bucket) ?? 0) + 1);
    }

    const toSortedList = (map: Map<string, number>, limit = 6) =>
      Array.from(map.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);

    const timeline = Array.from(timelineCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => a.label.localeCompare(b.label));

    // Event counts for funnel
    const countEvent = (name: string) =>
      events.filter((e) => e.event_type === name).length;

    const funnel = [
      { stage: "Page Views", count: pageviews.length },
      { stage: "Login Opened", count: countEvent("login_modal_open") },
      { stage: "Google Sign-In Clicks", count: countEvent("google_login_click") },
      { stage: "Total Signed Up Users", count: users.length },
      { stage: "Register Opened", count: countEvent("register_modal_open") },
      { stage: "Step 1 Completed", count: countEvent("register_step_1_done") },
      { stage: "Step 2 Confirmed", count: countEvent("register_step_2_done") },
      { stage: "Total Registrations", count: regs.length },
      {
        stage: "Accepted Passes",
        count: regs.filter((r) => r.status === "accepted").length,
      },
    ];

    // Core Web Vitals averages
    const metricNames = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
    const vitalsSummary = metricNames.map((name) => {
      const samples = vitals.filter((v) => v.metric_name === name);
      if (samples.length === 0) {
        return {
          name,
          avg: null as number | null,
          p75: null as number | null,
          count: 0,
          rating: null as "good" | "needs-improvement" | "poor" | null,
        };
      }
      const sorted = samples.map((s) => Number(s.value)).sort((a, b) => a - b);
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const avg = sum / sorted.length;
      const p75Idx = Math.min(
        sorted.length - 1,
        Math.floor(sorted.length * 0.75)
      );
      const p75 = sorted[p75Idx];
      return {
        name,
        avg: Number(avg.toFixed(name === "CLS" ? 3 : 0)),
        p75: Number(p75.toFixed(name === "CLS" ? 3 : 0)),
        count: sorted.length,
        rating: rateVital(name, p75),
      };
    });

    const recentEvents = events.slice(0, 20).map((e) => ({
      eventType: e.event_type,
      path: e.path,
      deviceType: e.device_type,
      browser: e.browser || "Other",
      referrer: e.referrer || "Direct",
      createdAt: e.created_at,
    }));

    const conversionRate =
      users.length > 0
        ? Number(((regs.length / users.length) * 100).toFixed(1))
        : 0;

    const response = NextResponse.json(
      {
        range: rangeKey,
        missingTables,
        tableError: missingTables
          ? "Analytics tables not found yet. Run the analytics SQL section in supabase/schema.sql to enable live in-portal analytics & Web Vitals."
          : eventsRes.error?.message || vitalsRes.error?.message || null,
        kpis: {
          pageviews: pageviews.length,
          uniqueSessions,
          totalUsers: users.length,
          totalRegistrations: regs.length,
          acceptedRegistrations: regs.filter((r) => r.status === "accepted")
            .length,
          conversionRate,
          uploadErrors: countEvent("upload_error"),
        },
        timeline,
        topPages: toSortedList(pageCounts, 6),
        topReferrers: toSortedList(refCounts, 6),
        devices: Object.entries(deviceCounts).map(([label, count]) => ({
          label,
          count,
        })),
        browsers: toSortedList(browserCounts, 5),
        funnel,
        vitals: vitalsSummary,
        vitalsUpdatedAt: new Date().toISOString(),
        recentEvents,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    if (refreshed) attachAuthCookies(response, user);
    return response;
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[GET /api/portal/analytics] error:", err);
    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}
