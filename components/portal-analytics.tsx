"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FiActivity,
  FiAlertTriangle,
  FiGlobe,
  FiMonitor,
  FiRefreshCw,
  FiSmartphone,
  FiTablet,
  FiTrendingUp,
} from "react-icons/fi";

interface AnalyticsData {
  range: string;
  missingTables: boolean;
  tableError: string | null;
  kpis: {
    pageviews: number;
    uniqueSessions: number;
    totalUsers: number;
    totalRegistrations: number;
    acceptedRegistrations: number;
    conversionRate: number;
    uploadErrors: number;
  };
  timeline: { label: string; count: number }[];
  topPages: { label: string; count: number }[];
  topReferrers: { label: string; count: number }[];
  devices: { label: string; count: number }[];
  browsers: { label: string; count: number }[];
  funnel: { stage: string; count: number }[];
  vitals: {
    name: string;
    avg: number | null;
    p75: number | null;
    count: number;
    rating: "good" | "needs-improvement" | "poor" | null;
  }[];
  vitalsUpdatedAt?: string;
  recentEvents: {
    eventType: string;
    path: string;
    deviceType: string;
    browser: string;
    referrer: string;
    createdAt: string;
  }[];
}

const VITAL_DESCRIPTIONS: Record<string, string> = {
  LCP: "Largest Contentful Paint (≤ 2.5s good)",
  INP: "Interaction to Next Paint (≤ 200ms good)",
  CLS: "Cumulative Layout Shift (≤ 0.1 good)",
  FCP: "First Contentful Paint (≤ 1.8s good)",
  TTFB: "Time to First Byte (≤ 800ms good)",
};

function formatVitalValue(name: string, val: number | null): string {
  if (val === null) return "—";
  if (name === "CLS") return val.toFixed(3);
  if (name === "LCP" || name === "FCP") {
    return val >= 1000 ? `${(val / 1000).toFixed(2)}s` : `${Math.round(val)}ms`;
  }
  return `${Math.round(val)}ms`;
}

export default function PortalAnalytics() {
  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingVitals, setRefreshingVitals] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/analytics?range=${range}`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load analytics.");
        return;
      }
      setData(json as AnalyticsData);
    } catch {
      setError("Network error while loading analytics.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  const refreshVitalsOnly = useCallback(async () => {
    setRefreshingVitals(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/portal/analytics?range=${range}&only=vitals`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to refresh Core Web Vitals.");
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              vitals: json.vitals,
              vitalsUpdatedAt: json.vitalsUpdatedAt,
              missingTables: json.missingTables,
              tableError: json.tableError,
            }
          : prev
      );
    } catch {
      setError("Network error while refreshing Core Web Vitals.");
    } finally {
      setRefreshingVitals(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const maxTimeline = Math.max(
    1,
    ...(data?.timeline.map((t) => t.count) ?? [1])
  );
  const maxFunnel = Math.max(
    1,
    ...(data?.funnel.map((f) => f.count) ?? [1])
  );
  const totalDevices = Math.max(
    1,
    (data?.devices ?? []).reduce((sum, d) => sum + d.count, 0)
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-nes-border bg-nes-emerald/35 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-nes-gold">
            Live Site Analytics &amp; Speed Insights
          </p>
          <p className="text-xs text-nes-muted">
            Self-hosted mirror inside your Supabase DB alongside Vercel Analytics &amp; Speed Insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["24h", "7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
                range === r
                  ? "bg-nes-gold text-nes-dark"
                  : "border border-nes-border text-nes-muted hover:text-nes-ivory"
              }`}
            >
              {r === "all" ? "All Time" : r}
            </button>
          ))}
          <button
            type="button"
            onClick={loadAnalytics}
            className="inline-flex items-center gap-1.5 rounded-full border border-nes-border px-3.5 py-1.5 text-xs uppercase tracking-wider text-nes-ivory hover:border-nes-gold"
          >
            <FiRefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-400/50 bg-red-500/15 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {data?.tableError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-nes-gold/50 bg-nes-gold/10 px-4 py-3 text-sm text-nes-gold">
          <FiAlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>{data.tableError}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-2xl border border-nes-border bg-nes-emerald/20 py-16 text-center text-sm text-nes-muted">
          Loading analytics &amp; Core Web Vitals...
        </div>
      ) : data ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <KpiCard label="Page Views" value={String(data.kpis.pageviews)} accent="text-nes-ivory" />
            <KpiCard label="Unique Sessions" value={String(data.kpis.uniqueSessions)} accent="text-nes-gold" />
            <KpiCard label="Total Signups" value={String(data.kpis.totalUsers)} accent="text-nes-ivory" />
            <KpiCard label="Registrations" value={String(data.kpis.totalRegistrations)} accent="text-nes-green" />
            <KpiCard label="Signup → Reg %" value={`${data.kpis.conversionRate}%`} accent="text-nes-gold" />
            <KpiCard label="Upload Errors" value={String(data.kpis.uploadErrors)} accent={data.kpis.uploadErrors > 0 ? "text-red-300" : "text-nes-green"} />
          </div>

          {/* Core Web Vitals (mirrors Vercel Speed Insights) */}
          <div className="rounded-2xl border border-nes-border bg-nes-emerald/25 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FiActivity className="text-nes-gold" size={18} />
                <h2 className="text-sm font-semibold uppercase tracking-widest text-nes-gold">
                  Core Web Vitals (Speed Insights p75)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {data.vitalsUpdatedAt && (
                  <span className="text-[11px] text-nes-muted">
                    Updated{" "}
                    {new Date(data.vitalsUpdatedAt).toLocaleTimeString(
                      "en-IN",
                      {
                        timeZone: "Asia/Kolkata",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      }
                    )}{" "}
                    IST
                  </span>
                )}
                <button
                  type="button"
                  onClick={refreshVitalsOnly}
                  disabled={refreshingVitals}
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-gold bg-nes-gold/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-nes-gold transition hover:bg-nes-gold hover:text-nes-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FiRefreshCw
                    size={12}
                    className={refreshingVitals ? "animate-spin" : ""}
                  />
                  {refreshingVitals ? "Updating..." : "Refresh Vitals"}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {data.vitals.map((v) => {
                const badgeCls =
                  v.rating === "good"
                    ? "border-nes-green/50 bg-nes-green/15 text-emerald-200"
                    : v.rating === "needs-improvement"
                    ? "border-nes-gold/50 bg-nes-gold/15 text-nes-gold"
                    : v.rating === "poor"
                    ? "border-red-400/50 bg-red-500/15 text-red-300"
                    : "border-nes-border bg-nes-dark/50 text-nes-muted";

                return (
                  <div
                    key={v.name}
                    className="rounded-2xl border border-nes-border bg-nes-dark/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-widest text-nes-muted">
                        {v.name}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeCls}`}
                      >
                        {v.rating ? v.rating.replace("-", " ") : "no data"}
                      </span>
                    </div>
                    <p className="mt-2 font-humaneMedium text-5xl leading-none text-nes-ivory">
                      {formatVitalValue(v.name, v.p75)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-nes-muted">
                      Avg: {formatVitalValue(v.name, v.avg)} • {v.count} samples
                    </p>
                    <p className="mt-1 text-[10px] text-nes-muted/75">
                      {VITAL_DESCRIPTIONS[v.name]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Traffic Timeline + Funnel */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Page Views Chart */}
            <div className="rounded-2xl border border-nes-border bg-nes-emerald/25 p-5 lg:col-span-7">
              <div className="mb-4 flex items-center gap-2">
                <FiTrendingUp className="text-nes-green" size={18} />
                <h2 className="text-sm font-semibold uppercase tracking-widest text-nes-gold">
                  Page Views Over Time
                </h2>
              </div>
              {data.timeline.length === 0 ? (
                <p className="py-12 text-center text-sm text-nes-muted">
                  No pageview events recorded in this period yet.
                </p>
              ) : (
                <div className="flex h-52 items-end gap-2 pt-4">
                  {data.timeline.map((point) => {
                    const pct = Math.max(6, (point.count / maxTimeline) * 100);
                    return (
                      <div
                        key={point.label}
                        className="group flex flex-1 flex-col items-center gap-2 h-full justify-end"
                      >
                        <span className="text-[10px] font-semibold text-nes-gold opacity-80 group-hover:opacity-100">
                          {point.count}
                        </span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-nes-green to-nes-gold"
                        />
                        <span className="truncate max-w-full text-[10px] text-nes-muted">
                          {range === "24h" ? point.label : point.label.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Conversion Funnel */}
            <div className="rounded-2xl border border-nes-border bg-nes-emerald/25 p-5 lg:col-span-5">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-nes-gold">
                Registration Funnel
              </h2>
              <div className="space-y-3">
                {data.funnel.map((step) => {
                  const pct = Math.max(
                    step.count > 0 ? 4 : 0,
                    (step.count / maxFunnel) * 100
                  );
                  return (
                    <div key={step.stage} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-nes-ivory">{step.stage}</span>
                        <span className="font-mono font-semibold text-nes-gold">
                          {step.count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-nes-dark">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-nes-green to-nes-gold"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Breakdowns: Top Pages, Referrers, Devices & Browsers */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <BreakdownCard title="Top Pages" icon={<FiGlobe size={15} />} items={data.topPages} />
            <BreakdownCard title="Top Referrers" icon={<FiGlobe size={15} />} items={data.topReferrers} />
            <div className="rounded-2xl border border-nes-border bg-nes-emerald/25 p-5 space-y-5">
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-nes-gold">
                  Devices
                </h3>
                <div className="space-y-2.5">
                  {data.devices.map((d) => {
                    const pct = Math.round((d.count / totalDevices) * 100);
                    const icon =
                      d.label === "mobile" ? (
                        <FiSmartphone size={13} />
                      ) : d.label === "tablet" ? (
                        <FiTablet size={13} />
                      ) : (
                        <FiMonitor size={13} />
                      );
                    return (
                      <div key={d.label} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 capitalize text-nes-ivory">
                            {icon} {d.label}
                          </span>
                          <span className="text-nes-muted">
                            {d.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-nes-dark">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-nes-green"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-nes-border/50 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-nes-gold">
                  Browsers
                </h3>
                <div className="flex flex-wrap gap-2">
                  {data.browsers.length === 0 ? (
                    <span className="text-xs text-nes-muted">No data</span>
                  ) : (
                    data.browsers.map((b) => (
                      <span
                        key={b.label}
                        className="rounded-full border border-nes-border bg-nes-dark/70 px-3 py-1 text-xs text-nes-ivory"
                      >
                        {b.label}: <strong className="text-nes-gold">{b.count}</strong>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Events Log */}
          <div className="rounded-2xl border border-nes-border bg-nes-emerald/20">
            <div className="border-b border-nes-border/60 px-5 py-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-nes-gold">
                Recent Events (Last 20)
              </h2>
            </div>
            <div className="nes-scrollbar-x overflow-x-auto pb-1">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-nes-border/50 bg-nes-emerald/60 text-[10px] uppercase tracking-wider text-nes-gold">
                    <th className="px-4 py-2.5">Event</th>
                    <th className="px-4 py-2.5">Path</th>
                    <th className="px-4 py-2.5">Device / Browser</th>
                    <th className="px-4 py-2.5">Referrer</th>
                    <th className="px-4 py-2.5 text-right">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nes-border/40">
                  {data.recentEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-nes-muted"
                      >
                        No events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recentEvents.map((ev, i) => (
                      <tr key={i} className="hover:bg-nes-emerald/30">
                        <td className="px-4 py-2.5 font-mono text-emerald-200">
                          {ev.eventType}
                        </td>
                        <td className="px-4 py-2.5 text-nes-ivory">{ev.path}</td>
                        <td className="px-4 py-2.5 capitalize text-nes-muted">
                          {ev.deviceType} • {ev.browser}
                        </td>
                        <td className="px-4 py-2.5 text-nes-muted">
                          {ev.referrer}
                        </td>
                        <td className="px-4 py-2.5 text-right text-nes-muted">
                          {new Date(ev.createdAt).toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata",
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function KpiCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-nes-border bg-nes-emerald/40 p-4">
      <p className="text-[10px] font-medium uppercase tracking-widest text-nes-muted">
        {label}
      </p>
      <p className={`mt-1 font-humaneMedium text-5xl leading-none ${accent}`}>
        {value}
      </p>
    </div>
  );
}

function BreakdownCard({
  title,
  icon,
  items,
}: {
  title: string;
  icon: React.ReactNode;
  items: { label: string; count: number }[];
}) {
  return (
    <div className="rounded-2xl border border-nes-border bg-nes-emerald/25 p-5">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-nes-gold">
        {icon} {title}
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-nes-muted">No data yet</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="truncate text-nes-ivory">{item.label}</span>
              <span className="rounded-full bg-nes-dark px-2.5 py-0.5 font-mono text-nes-gold">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
