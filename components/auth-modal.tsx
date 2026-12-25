"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  FiCheckCircle,
  FiLock,
  FiLogOut,
  FiPhone,
  FiShield,
  FiUser,
  FiX,
} from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { useAuth } from "./auth-provider";

export default function AuthModal() {
  const {
    user,
    registration,
    authBanner,
    loginModalOpen,
    clearAuthBanner,
    closeModals,
    openRegister,
    setUser,
    logout,
    startGoogleLogin,
  } = useAuth();

  const [phone, setPhone] = useState("");
  const [editingPhone, setEditingPhone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (user?.phone) {
      setPhone(user.phone);
    } else {
      setPhone("");
    }
    setEditingPhone(Boolean(user && !user.phone));
    setError(null);
    setSavedNotice(null);
    if (loginModalOpen) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [user, loginModalOpen]);

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    setSaving(true);

    try {
      const res = await fetch("/api/auth/phone", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save contact number.");
        return;
      }
      setUser(data.user);
      setEditingPhone(false);
      setSavedNotice("Contact number saved to your profile.");
      clearAuthBanner();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const canAccessPortal =
    user?.role === "admin" || user?.role === "registration-team";

  const statusBadge = () => {
    if (!registration) return null;
    const styles: Record<string, string> = {
      pending: "bg-nes-gold/20 text-nes-gold border-nes-gold/50",
      accepted: "bg-nes-green/20 text-nes-green border-nes-green/50",
      rejected: "bg-red-500/20 text-red-300 border-red-400/50",
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-semibold uppercase tracking-widest ${
          styles[registration.status] || styles.pending
        }`}
      >
        {(registration.status === "accepted" ||
          registration.status === "rejected") && <FiLock size={11} />}
        {registration.status}
      </span>
    );
  };

  return (
    <AnimatePresence>
      {loginModalOpen && (
        <motion.div
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label="NES 2027 Account"
          initial={{ y: "100%", opacity: 0.96 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.96 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[1000] flex h-[100dvh] flex-col overflow-hidden bg-nes-dark text-nes-ivory will-change-transform"
        >
          {/* Decorative background accents clipped cleanly to viewport */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/linedraw.svg"
              alt=""
              aria-hidden="true"
              className="absolute -top-24 -right-24 w-72 rotate-[110deg] opacity-30"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/linedraw.svg"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-24 -left-24 w-72 opacity-25"
            />
          </div>

          {/* Top Bar */}
          <header className="relative z-20 shrink-0 border-b border-nes-border/60 bg-nes-dark/90 backdrop-blur-md">
            <div className="flex items-center justify-between px-6 py-4 lg:px-12">
              <div className="flex items-center gap-3 font-helveticaNeue">
                <span className="h-2.5 w-2.5 rounded-full bg-nes-gold" />
                <span className="text-xs font-medium uppercase tracking-[0.25em] text-nes-gold">
                  NES 2027 • {user ? "Member Profile" : "Sign In / Sign Up"}
                </span>
              </div>

              <button
                type="button"
                onClick={closeModals}
                aria-label="Close account screen"
                className="inline-flex items-center gap-2 rounded-full border-[2px] border-white/80 px-4 py-1.5 font-helveticaNeue text-xs font-medium uppercase tracking-widest text-white transition hover:border-nes-gold hover:bg-nes-gold hover:text-nes-dark"
              >
                Close <FiX size={16} />
              </button>
            </div>
            <motion.div
              style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
              className="h-[2px] w-full bg-gradient-to-r from-nes-green via-nes-gold to-nes-green"
            />
          </header>

          {/* Scrollable Body */}
          <div
            ref={scrollContainerRef}
            className="nes-scrollbar relative z-10 flex-1 overflow-x-hidden overflow-y-auto"
          >
          {/* Full-screen 2-column editorial card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto grid min-h-full w-full max-w-[1400px] grid-cols-1 items-center gap-8 px-6 py-6 lg:grid-cols-12 lg:px-12 lg:py-8"
          >
            {/* Left Editorial Column */}
            <div className="space-y-4 lg:col-span-6">
              <p className="font-bodoniseventytwo text-2xl lowercase text-nes-gold sm:text-3xl">
                {user ? "welcome back to" : "step into the summit"}
              </p>
              <h1 className="font-humaneMedium text-[clamp(3.8rem,8.5vw,8rem)] uppercase leading-[0.82] tracking-tight text-nes-ivory">
                {user ? (
                  <>
                    Your <span className="text-nes-green">NES</span>
                    <br />
                    Profile
                  </>
                ) : (
                  <>
                    Build{" "}
                    <span className="text-nes-gold">Empires.</span>
                    <br />
                    Join <span className="text-nes-green">NES 2027.</span>
                  </>
                )}
              </h1>
              <p className="max-w-lg font-helveticaNeue text-sm uppercase leading-relaxed tracking-wide text-nes-muted sm:text-base">
                {user
                  ? "Manage your NES 2027 account details, contact number, and registration status in one place."
                  : "Sign in with Google to unlock event registration. We securely fetch your name, email, and profile picture — and keep your session strictly inside HTTP-only JWT cookies."}
              </p>

              <div className="hidden items-center gap-4 pt-4 lg:flex">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/circlerotation.svg"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="nes-spin-12s pointer-events-none h-24 w-24 opacity-90"
                />
                <div className="font-helveticaNeue text-xs uppercase tracking-[0.2em] text-nes-muted">
                  <p className="text-nes-ivory">National Entrepreneurship Summit</p>
                  <p className="mt-1 text-nes-gold">
                    NIT Rourkela • E-Cell NITR
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Card */}
            <div className="lg:col-span-6">
              <div className="rounded-[32px] border border-nes-border bg-nes-emerald/65 p-6 font-helveticaNeue shadow-2xl backdrop-blur-sm sm:p-10">
                {authBanner && (
                  <div
                    className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
                      authBanner.type === "error"
                        ? "border-red-400/40 bg-red-500/15 text-red-200"
                        : authBanner.type === "success"
                        ? "border-nes-green/40 bg-nes-green/15 text-emerald-200"
                        : "border-nes-gold/40 bg-nes-gold/10 text-nes-gold"
                    }`}
                  >
                    {authBanner.message}
                  </div>
                )}

                {!user ? (
                  <div className="space-y-8 py-4 text-center">
                    <div className="space-y-2">
                      <h2 className="font-humaneMedium text-6xl uppercase leading-none text-nes-ivory">
                        Continue with{" "}
                        <span className="text-nes-gold">Google</span>
                      </h2>
                      <p className="mx-auto max-w-md text-sm text-nes-muted">
                        One-click login using your Google account. You&apos;ll be
                        asked for your contact number right after signing in if
                        it isn&apos;t already provided.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startGoogleLogin()}
                      className="mx-auto flex w-full max-w-md items-center justify-center gap-3 rounded-full bg-nes-ivory px-8 py-4 text-sm font-semibold uppercase tracking-widest text-nes-dark shadow-xl transition hover:scale-[1.02] hover:bg-white active:scale-[0.98]"
                    >
                      <FcGoogle size={24} />
                      Sign In / Sign Up with Google
                    </button>

                    <div className="rounded-2xl border border-nes-border/70 bg-nes-dark/50 px-5 py-4 text-xs leading-relaxed text-nes-muted">
                      <p className="font-semibold uppercase tracking-wider text-nes-gold">
                        Eligibility &amp; Security Notice
                      </p>
                      <p className="mt-1">
                        Sessions use HTTP-only JWT cookies only (no local
                        storage). Students from ITER / SOA are not permitted to
                        register.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Profile Header */}
                    <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-nes-border bg-nes-dark/70 p-5">
                      {user.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.avatar_url}
                          alt={user.name}
                          referrerPolicy="no-referrer"
                          className="h-20 w-20 rounded-full border-2 border-nes-gold object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-nes-gold bg-nes-emerald text-nes-gold">
                          <FiUser size={32} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-2xl font-semibold text-nes-ivory">
                            {user.name}
                          </h2>
                          <span className="rounded-full border border-nes-gold/50 bg-nes-gold/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-nes-gold">
                            {user.role}
                          </span>
                        </div>
                        <p className="truncate text-sm text-nes-muted">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    {/* Contact Number */}
                    <div className="rounded-2xl border border-nes-border bg-nes-dark/50 p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-nes-gold">
                          <FiPhone size={14} /> Contact Number
                        </span>
                        {user.phone && !editingPhone && (
                          <button
                            type="button"
                            onClick={() => setEditingPhone(true)}
                            className="text-xs uppercase tracking-widest text-nes-green hover:underline"
                          >
                            Edit
                          </button>
                        )}
                      </div>

                      {editingPhone ? (
                        <form onSubmit={handleSavePhone} className="space-y-3">
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="e.g. 9876543210"
                            required
                            className="w-full rounded-xl border border-nes-border bg-nes-dark px-4 py-3 text-sm text-nes-ivory placeholder:text-nes-muted/60 focus:border-nes-gold focus:outline-none"
                          />
                          {error && (
                            <p className="text-xs text-red-300">{error}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={saving}
                              className="flex-1 rounded-full bg-nes-green px-5 py-3 text-xs font-semibold uppercase tracking-widest text-nes-dark transition hover:brightness-110 disabled:opacity-60"
                            >
                              {saving ? "Saving..." : "Save Number"}
                            </button>
                            {user.phone && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPhone(user.phone || "");
                                  setEditingPhone(false);
                                  setError(null);
                                }}
                                className="rounded-full border border-nes-border px-5 py-3 text-xs uppercase tracking-widest text-nes-muted hover:text-nes-ivory"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </form>
                      ) : (
                        <p className="text-base text-nes-ivory">{user.phone}</p>
                      )}

                      {savedNotice && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                          <FiCheckCircle size={14} /> {savedNotice}
                        </p>
                      )}
                    </div>

                    {/* Registration Status Card */}
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-nes-border bg-nes-dark/50 p-5">
                      <div className="space-y-1.5">
                        <p className="text-xs uppercase tracking-widest text-nes-muted">
                          Registration Status
                        </p>
                        {registration ? (
                          statusBadge()
                        ) : (
                          <p className="text-sm text-nes-ivory">
                            Not registered yet
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={openRegister}
                        className="rounded-full bg-nes-gold px-6 py-3 text-xs font-semibold uppercase tracking-widest text-nes-dark transition hover:brightness-110"
                      >
                        {registration ? "View Registration" : "Register Now"}
                      </button>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-nes-border/60 pt-5">
                      {canAccessPortal ? (
                        <Link
                          href="/portal"
                          onClick={closeModals}
                          className="inline-flex items-center gap-2 rounded-full border-[2px] border-nes-gold bg-nes-gold/15 px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-nes-gold transition hover:bg-nes-gold hover:text-nes-dark"
                        >
                          <FiShield size={14} />
                          Open Portal
                        </Link>
                      ) : (
                        <span />
                      )}

                      <button
                        type="button"
                        onClick={logout}
                        className="inline-flex items-center gap-2 rounded-full border border-red-400/50 px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-red-300 transition hover:bg-red-500/20"
                      >
                        <FiLogOut size={14} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
