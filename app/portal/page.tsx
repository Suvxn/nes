"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  FiArrowLeft,
  FiBarChart2,
  FiCheck,
  FiDownload,
  FiExternalLink,
  FiLock,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useAuth } from "@/components/auth-provider";
import PortalAnalytics from "@/components/portal-analytics";
import type { AppUser, RegistrationRecord } from "@/types/auth";

interface RegStats {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
}

interface UserStats {
  total: number;
  admins: number;
  registrationTeam: number;
  standardUsers: number;
}

export default function PortalPage() {
  const { user, loading, openLogin } = useAuth();
  const isAdmin = user?.role === "admin";
  const isStaff = user?.role === "admin" || user?.role === "registration-team";

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  // Enable sleek NES scrollbar on the Portal page
  useEffect(() => {
    document.documentElement.classList.add("portal-scroll");
    return () => {
      document.documentElement.classList.remove("portal-scroll");
    };
  }, []);

  const [tab, setTab] = useState<"registrations" | "users" | "analytics">(
    "registrations"
  );

  // Registrations state
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [regStats, setRegStats] = useState<RegStats>({
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0,
  });
  const [regSearch, setRegSearch] = useState("");
  const [regStatusFilter, setRegStatusFilter] = useState<string>("all");
  const [loadingRegs, setLoadingRegs] = useState(false);

  // Users state (Admin only)
  const [users, setUsers] = useState<AppUser[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    total: 0,
    admins: 0,
    registrationTeam: 0,
    standardUsers: 0,
  });
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
  const [loadingUsers, setLoadingUsers] = useState(false);

  // UI feedback
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Image preview lightbox
  const [lightbox, setLightbox] = useState<{
    title: string;
    primaryUrl: string;
    secondaryUrl?: string | null;
    secondaryLabel?: string;
  } | null>(null);

  // Reject / review note dialog
  const [reviewModal, setReviewModal] = useState<{
    reg: RegistrationRecord;
    status: "accepted" | "rejected";
  } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchRegistrations = useCallback(async () => {
    if (!isStaff) return;
    setLoadingRegs(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (regSearch.trim()) qs.set("search", regSearch.trim());
      if (regStatusFilter !== "all") qs.set("status", regStatusFilter);
      const res = await fetch(`/api/portal/registrations?${qs.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load registrations.");
        return;
      }
      setRegistrations(data.registrations ?? []);
      setRegStats(
        data.stats ?? { total: 0, pending: 0, accepted: 0, rejected: 0 }
      );
    } catch {
      setError("Network error while loading registrations.");
    } finally {
      setLoadingRegs(false);
    }
  }, [isStaff, regSearch, regStatusFilter]);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (userSearch.trim()) qs.set("search", userSearch.trim());
      if (userRoleFilter !== "all") qs.set("role", userRoleFilter);
      const res = await fetch(`/api/portal/users?${qs.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load users.");
        return;
      }
      setUsers(data.users ?? []);
      setUserStats(
        data.stats ?? {
          total: 0,
          admins: 0,
          registrationTeam: 0,
          standardUsers: 0,
        }
      );
    } catch {
      setError("Network error while loading users.");
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, userSearch, userRoleFilter]);

  useEffect(() => {
    if (!loading && isStaff) {
      fetchRegistrations();
    }
  }, [loading, isStaff, fetchRegistrations]);

  useEffect(() => {
    if (!loading && isAdmin) {
      fetchUsers();
    }
  }, [loading, isAdmin, fetchUsers]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModal) return;
    setUpdatingId(reviewModal.reg.id);
    setError(null);
    try {
      const res = await fetch(
        `/api/portal/registrations/${reviewModal.reg.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            status: reviewModal.status,
            reviewNote: reviewNote.trim() || null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update registration status.");
        return;
      }
      setReviewModal(null);
      setReviewNote("");
      showToast(
        `Registration for ${reviewModal.reg.full_name} marked as ${reviewModal.status}.`
      );
      fetchRegistrations();
    } catch {
      setError("Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRoleChange = async (
    targetUser: AppUser,
    nextRole: "user" | "registration-team"
  ) => {
    if (targetUser.role === "admin" || targetUser.role === nextRole) return;
    setUpdatingId(targetUser.id);
    setError(null);
    try {
      const res = await fetch(`/api/portal/users/${targetUser.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update role.");
        return;
      }
      showToast(`${targetUser.name} is now "${nextRole}".`);
      fetchUsers();
    } catch {
      setError("Network error while updating role.");
    } finally {
      setUpdatingId(null);
    }
  };

  const triggerExport = (
    type: "registrations" | "users",
    format: "xlsx" | "csv"
  ) => {
    window.location.href = `/api/portal/export?type=${type}&format=${format}`;
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-nes-dark pt-28 font-helveticaNeue text-nes-muted">
        Verifying your portal access...
      </div>
    );
  }

  // Unauthenticated or insufficient role
  if (!user || !isStaff) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-nes-dark px-6 pt-28 text-center font-helveticaNeue text-nes-ivory">
        <div className="max-w-md space-y-5 rounded-3xl border border-nes-border bg-nes-emerald/40 p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-nes-gold/50 bg-nes-gold/10 text-nes-gold">
            <FiLock size={24} />
          </div>
          <h1 className="font-humaneMedium text-6xl uppercase leading-none text-nes-ivory">
            Restricted <span className="text-nes-gold">Portal</span>
          </h1>
          <p className="text-sm text-nes-muted">
            {!user
              ? "Please sign in with an authorized admin or registration-team account to access the NES 2027 Portal."
              : `Your account (${user.email}) currently has role "${user.role}". Only admin and registration-team members can access this portal.`}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!user && (
              <button
                type="button"
                onClick={openLogin}
                className="rounded-full bg-nes-gold px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-nes-dark"
              >
                Sign In with Google
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-nes-border px-5 py-2.5 text-xs uppercase tracking-wider text-nes-ivory hover:border-nes-gold"
            >
              <FiArrowLeft size={14} /> Back Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-nes-dark px-4 pb-20 pt-32 font-helveticaNeue text-nes-ivory sm:px-8 lg:px-12">
      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
        className="fixed left-0 top-0 z-[60] h-[3px] w-full bg-gradient-to-r from-nes-green via-nes-gold to-nes-green"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-[1440px] space-y-8"
      >
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-nes-border/60 pb-6">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-nes-muted transition hover:text-nes-gold"
            >
              <FiArrowLeft size={14} /> Back to NES 2027
            </Link>
            <h1 className="font-humaneMedium text-6xl uppercase leading-none tracking-wide text-nes-ivory sm:text-7xl">
              {isAdmin ? "Admin &" : "Registration"}{" "}
              <span className="text-nes-gold">Portal</span>
            </h1>
            <p className="mt-2 text-sm text-nes-muted">
              Signed in as{" "}
              <span className="text-nes-ivory">{user.name}</span> ({user.email})
              • Role:{" "}
              <span className="font-semibold uppercase text-nes-gold">
                {user.role}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              fetchRegistrations();
              if (isAdmin) fetchUsers();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-nes-border px-4 py-2 text-xs uppercase tracking-wider text-nes-ivory transition hover:border-nes-gold hover:text-nes-gold"
          >
            <FiRefreshCw size={14} /> Refresh Data
          </button>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
          {isAdmin && (
            <StatCard
              label="Total Signups"
              value={userStats.total}
              accent="text-nes-ivory"
            />
          )}
          <StatCard
            label="Registrations"
            value={regStats.total}
            accent="text-nes-ivory"
          />
          <StatCard
            label="Pending"
            value={regStats.pending}
            accent="text-nes-gold"
          />
          <StatCard
            label="Accepted"
            value={regStats.accepted}
            accent="text-nes-green"
          />
          <StatCard
            label="Rejected"
            value={regStats.rejected}
            accent="text-red-300"
          />
        </div>

        {/* Alerts */}
        {error && (
          <div className="rounded-2xl border border-red-400/50 bg-red-500/15 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}
        {toast && (
          <div className="rounded-2xl border border-nes-green/50 bg-nes-green/15 px-4 py-3 text-sm text-emerald-200">
            {toast}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setTab("registrations")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
              tab === "registrations"
                ? "bg-nes-gold text-nes-dark"
                : "border border-nes-border text-nes-muted hover:border-nes-gold hover:text-nes-ivory"
            }`}
          >
            <FiShield size={14} />
            Registrations ({regStats.total})
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setTab("users")}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                tab === "users"
                  ? "bg-nes-gold text-nes-dark"
                  : "border border-nes-border text-nes-muted hover:border-nes-gold hover:text-nes-ivory"
              }`}
            >
              <FiUsers size={14} />
              Logins &amp; Roles ({userStats.total})
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setTab("analytics")}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                tab === "analytics"
                  ? "bg-nes-gold text-nes-dark"
                  : "border border-nes-border text-nes-muted hover:border-nes-gold hover:text-nes-ivory"
              }`}
            >
              <FiBarChart2 size={14} />
              Analytics &amp; Vitals
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
        {/* REGISTRATIONS TAB */}
        {tab === "registrations" && (
          <motion.section
            key="tab-registrations"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-nes-border bg-nes-emerald/35 p-4">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1 max-w-sm">
                  <FiSearch
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-nes-muted"
                  />
                  <input
                    type="text"
                    value={regSearch}
                    onChange={(e) => setRegSearch(e.target.value)}
                    placeholder="Search name, email, college, UTR..."
                    className="w-full rounded-full border border-nes-border bg-nes-dark py-2 pl-10 pr-4 text-sm text-nes-ivory placeholder:text-nes-muted/60 focus:border-nes-gold focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {["all", "pending", "accepted", "rejected"].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRegStatusFilter(s)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
                        regStatusFilter === s
                          ? "bg-nes-green text-nes-dark"
                          : "border border-nes-border text-nes-muted hover:text-nes-ivory"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => triggerExport("registrations", "xlsx")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-gold bg-nes-gold/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-nes-gold transition hover:bg-nes-gold hover:text-nes-dark"
                >
                  <FiDownload size={13} /> Export .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => triggerExport("registrations", "csv")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-border px-4 py-2 text-xs font-medium uppercase tracking-wider text-nes-ivory transition hover:border-nes-gold"
                >
                  <FiDownload size={13} /> Export .csv
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="nes-scrollbar-x overflow-x-auto rounded-2xl border border-nes-border bg-nes-emerald/20 pb-1">
              <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-nes-gold/40 bg-nes-emerald/80 text-[11px] uppercase tracking-wider text-nes-gold">
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">Participant</th>
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5">College &amp; Roll No</th>
                    <th className="px-4 py-3.5">ID Card</th>
                    <th className="px-4 py-3.5">Payment Info</th>
                    <th className="px-4 py-3.5">Proof</th>
                    <th className="px-4 py-3.5">Status &amp; Review</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nes-border/50">
                  {loadingRegs ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-12 text-center text-nes-muted"
                      >
                        Loading registrations...
                      </td>
                    </tr>
                  ) : registrations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-12 text-center text-nes-muted"
                      >
                        No registrations found.
                      </td>
                    </tr>
                  ) : (
                    registrations.map((reg, index) => {
                      const idCardPreview = reg.id_card_imagekit_url || "";
                      const proofPreview =
                        reg.payment_proof_imagekit_url || "";
                      const isFinalized =
                        reg.status === "accepted" || reg.status === "rejected";
                      return (
                        <tr
                          key={reg.id}
                          className="transition hover:bg-nes-emerald/35"
                        >
                          <td className="px-4 py-3.5 text-xs text-nes-muted">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-nes-ivory">
                              {reg.full_name}
                            </p>
                            <p className="text-xs text-nes-muted">
                              {new Date(reg.created_at).toLocaleString(
                                "en-IN",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="text-nes-ivory">{reg.email}</p>
                            <p className="mt-0.5 text-nes-muted">{reg.phone}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-medium text-nes-ivory">
                              {reg.college_name}
                            </p>
                            <p className="mt-0.5 text-nes-muted">
                              Roll: {reg.enrollment_no}
                            </p>
                            {reg.city_state && (
                              <p className="text-nes-muted/80">
                                {reg.city_state}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {idCardPreview ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightbox({
                                    title: `ID Card — ${reg.full_name}`,
                                    primaryUrl: idCardPreview,
                                  })
                                }
                                className="group relative overflow-hidden rounded-lg border border-nes-border"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={idCardPreview}
                                  alt="Student ID"
                                  className="h-12 w-16 object-cover transition group-hover:scale-110"
                                />
                              </button>
                            ) : (
                              <span className="text-xs text-nes-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-semibold text-nes-gold">
                              ₹{reg.registration_fee}
                            </p>
                            <p className="mt-0.5 font-mono text-nes-ivory">
                              UTR: {reg.utr_id}
                            </p>
                            <p className="font-mono text-nes-muted">
                              TXN: {reg.transaction_id}
                            </p>
                            {reg.payment_app && (
                              <p className="text-nes-muted/80">
                                {reg.payment_app}
                                {reg.payment_date
                                  ? ` • ${reg.payment_date}`
                                  : ""}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {proofPreview ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightbox({
                                    title: `Payment Proof — ${reg.full_name}`,
                                    primaryUrl: proofPreview,
                                  })
                                }
                                className="group relative overflow-hidden rounded-lg border border-nes-border"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={proofPreview}
                                  alt="Payment proof"
                                  className="h-12 w-16 object-cover transition group-hover:scale-110"
                                />
                              </button>
                            ) : (
                              <span className="text-xs text-nes-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge status={reg.status} />
                            {reg.reviewed_at && (
                              <div className="mt-1.5 space-y-0.5 text-[11px] leading-snug text-nes-muted">
                                <p className="text-nes-ivory/90">
                                  By:{" "}
                                  <span className="font-medium text-nes-gold">
                                    {reg.reviewer?.name || "Reviewer"}
                                  </span>
                                </p>
                                {reg.reviewer?.email && (
                                  <p className="truncate max-w-[180px] text-nes-muted/80">
                                    {reg.reviewer.email}
                                  </p>
                                )}
                                <p className="text-nes-muted/80">
                                  {new Date(reg.reviewed_at).toLocaleString(
                                    "en-IN",
                                    {
                                      timeZone: "Asia/Kolkata",
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    }
                                  )}{" "}
                                  IST
                                </p>
                              </div>
                            )}
                            {reg.review_note && (
                              <p className="mt-1 max-w-[180px] text-[11px] italic text-nes-muted/90">
                                “{reg.review_note}”
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {isFinalized ? (
                              <span
                                title="Once accepted or rejected, status can only be altered directly from the Supabase database."
                                className="inline-flex items-center gap-1 rounded-full border border-nes-gold/40 bg-nes-gold/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-nes-gold"
                              >
                                <FiLock size={11} /> DB Only
                              </span>
                            ) : (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={updatingId === reg.id}
                                  onClick={() => {
                                    setReviewNote(reg.review_note || "");
                                    setReviewModal({ reg, status: "accepted" });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border border-nes-green/60 bg-nes-green/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-200 transition hover:bg-nes-green hover:text-nes-dark disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <FiCheck size={12} /> Accept
                                </button>
                                <button
                                  type="button"
                                  disabled={updatingId === reg.id}
                                  onClick={() => {
                                    setReviewNote(reg.review_note || "");
                                    setReviewModal({ reg, status: "rejected" });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border border-red-400/60 bg-red-500/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-red-200 transition hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <FiX size={12} /> Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-nes-muted">
              Note: Once a registration is marked accepted or rejected, it can
              only be altered directly inside the Supabase database (protected
              by a PostgreSQL trigger).
            </p>
          </motion.section>
        )}

        {/* USERS / LOGINS TAB (ADMIN ONLY) */}
        {tab === "users" && isAdmin && (
          <motion.section
            key="tab-users"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-nes-border bg-nes-emerald/35 p-4">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1 max-w-sm">
                  <FiSearch
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-nes-muted"
                  />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, or phone..."
                    className="w-full rounded-full border border-nes-border bg-nes-dark py-2 pl-10 pr-4 text-sm text-nes-ivory placeholder:text-nes-muted/60 focus:border-nes-gold focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {["all", "user", "registration-team", "admin"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserRoleFilter(r)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider transition ${
                        userRoleFilter === r
                          ? "bg-nes-green text-nes-dark"
                          : "border border-nes-border text-nes-muted hover:text-nes-ivory"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => triggerExport("users", "xlsx")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-gold bg-nes-gold/15 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-nes-gold transition hover:bg-nes-gold hover:text-nes-dark"
                >
                  <FiDownload size={13} /> Export .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => triggerExport("users", "csv")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-border px-4 py-2 text-xs font-medium uppercase tracking-wider text-nes-ivory transition hover:border-nes-gold"
                >
                  <FiDownload size={13} /> Export .csv
                </button>
              </div>
            </div>

            <div className="nes-scrollbar-x overflow-x-auto rounded-2xl border border-nes-border bg-nes-emerald/20 pb-1">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-nes-gold/40 bg-nes-emerald/80 text-[11px] uppercase tracking-wider text-nes-gold">
                    <th className="px-4 py-3.5">#</th>
                    <th className="px-4 py-3.5">User</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Contact Number</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5 text-right">Manage Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nes-border/50">
                  {loadingUsers ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-nes-muted"
                      >
                        Loading users...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-nes-muted"
                      >
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u, idx) => (
                      <tr
                        key={u.id}
                        className="transition hover:bg-nes-emerald/35"
                      >
                        <td className="px-4 py-3.5 text-xs text-nes-muted">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {u.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={u.avatar_url}
                                alt={u.name}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 rounded-full border border-nes-border object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-nes-border bg-nes-dark text-nes-gold">
                                <FiUser size={16} />
                              </div>
                            )}
                            <span className="font-medium text-nes-ivory">
                              {u.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-nes-ivory">
                          {u.email}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-nes-muted">
                          {u.phone || "Not provided"}
                        </td>
                        <td className="px-4 py-3.5">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-nes-muted">
                          {new Date(u.created_at).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {u.role === "admin" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-nes-gold/40 bg-nes-gold/10 px-3 py-1 text-[11px] uppercase tracking-wider text-nes-gold">
                              <FiLock size={11} /> DB Managed
                            </span>
                          ) : (
                            <select
                              value={u.role}
                              disabled={updatingId === u.id}
                              onChange={(e) =>
                                handleRoleChange(
                                  u,
                                  e.target.value as "user" | "registration-team"
                                )
                              }
                              className="rounded-full border border-nes-border bg-nes-dark px-3.5 py-1.5 text-xs uppercase tracking-wider text-nes-ivory focus:border-nes-gold focus:outline-none disabled:opacity-50"
                            >
                              <option value="user">user</option>
                              <option value="registration-team">
                                registration-team
                              </option>
                            </select>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-nes-muted">
              Note: Admin roles can only be granted or revoked directly inside
              the Supabase database (protected by a PostgreSQL trigger).
            </p>
          </motion.section>
        )}

        {/* ANALYTICS & CORE WEB VITALS TAB (ADMIN ONLY) */}
        {tab === "analytics" && isAdmin && (
          <motion.section
            key="tab-analytics"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <PortalAnalytics />
          </motion.section>
        )}
        </AnimatePresence>
      </motion.div>

      {/* Image Lightbox Modal */}
      <AnimatePresence>
      {lightbox && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-3xl rounded-3xl border border-nes-border bg-nes-dark p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-nes-gold">
                {lightbox.title}
              </h3>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded-full border border-nes-border p-1.5 text-nes-muted hover:text-nes-ivory"
              >
                <FiX size={18} />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightbox.primaryUrl}
              alt={lightbox.title}
              className="mx-auto max-h-[70vh] rounded-xl border border-nes-border object-contain"
            />
            <div className="mt-4 flex flex-wrap justify-end gap-3">
              {lightbox.secondaryUrl && (
                <a
                  href={lightbox.secondaryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-nes-border px-4 py-2 text-xs uppercase tracking-wider text-nes-muted hover:border-nes-gold hover:text-nes-ivory"
                >
                  <FiExternalLink size={12} />{" "}
                  {lightbox.secondaryLabel || "Backup URL"}
                </a>
              )}
              <a
                href={lightbox.primaryUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-nes-gold px-4 py-2 text-xs font-semibold uppercase tracking-wider text-nes-dark"
              >
                <FiExternalLink size={12} /> Open Full Image
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Review / Accept / Reject Modal */}
      <AnimatePresence>
      {reviewModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setReviewModal(null)}
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleReviewSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-nes-border bg-nes-dark p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-nes-ivory">
              {reviewModal.status === "accepted" ? "Accept" : "Reject"}{" "}
              Registration
            </h3>
            <p className="text-sm text-nes-muted">
              Participant:{" "}
              <span className="text-nes-ivory">
                {reviewModal.reg.full_name}
              </span>{" "}
              ({reviewModal.reg.college_name})
            </p>
            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-wider text-nes-muted">
                {reviewModal.status === "rejected"
                  ? "Reason / Note (shown to student)"
                  : "Optional Note"}
              </span>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  reviewModal.status === "rejected"
                    ? "e.g. UTR mismatch or blurry payment screenshot."
                    : "e.g. Payment verified."
                }
                className="nes-scrollbar w-full rounded-xl border border-nes-border bg-nes-emerald/40 px-4 py-2.5 text-sm text-nes-ivory placeholder:text-nes-muted/60 focus:border-nes-gold focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="rounded-full border border-nes-border px-4 py-2 text-xs uppercase tracking-wider text-nes-muted hover:text-nes-ivory"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatingId === reviewModal.reg.id}
                className={`rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50 ${
                  reviewModal.status === "accepted"
                    ? "bg-nes-green text-nes-dark"
                    : "bg-red-500 text-white"
                }`}
              >
                Confirm{" "}
                {reviewModal.status === "accepted" ? "Accept" : "Reject"}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
      </AnimatePresence>
    </main>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-nes-border bg-nes-emerald/40 p-4">
      <p className="text-[11px] font-medium uppercase tracking-widest text-nes-muted">
        {label}
      </p>
      <p className={`mt-1 font-humaneMedium text-5xl leading-none ${accent}`}>
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: RegistrationRecord["status"] }) {
  const styles: Record<RegistrationRecord["status"], string> = {
    pending: "border-nes-gold/50 bg-nes-gold/15 text-nes-gold",
    accepted: "border-nes-green/50 bg-nes-green/15 text-nes-green",
    rejected: "border-red-400/50 bg-red-500/15 text-red-300",
  };
  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function RoleBadge({ role }: { role: AppUser["role"] }) {
  const styles: Record<AppUser["role"], string> = {
    admin: "border-nes-gold/50 bg-nes-gold/20 text-nes-gold",
    "registration-team": "border-nes-green/50 bg-nes-green/15 text-nes-green",
    user: "border-nes-border bg-nes-dark/70 text-nes-muted",
  };
  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${styles[role]}`}
    >
      {role}
    </span>
  );
}
