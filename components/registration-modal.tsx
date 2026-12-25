"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiLock,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import { useAuth } from "./auth-provider";
import {
  isBlockedIterSoaCollege,
  ITER_BLOCKED_MESSAGE,
  phoneSchema,
} from "@/lib/validation";
import { trackEvent } from "@/lib/analytics";

const MAX_UPLOAD_BYTES = 1 * 1024 * 1024; // 1 MB

interface UploadedImageState {
  imagekitUrl: string;
  imagekitFileId: string | null;
  previewUrl: string;
}

const STEPS = [
  {
    id: 1,
    label: "User Details",
    desc: "Identity, college verification & Student ID upload",
  },
  {
    id: 2,
    label: "Payment QR",
    desc: "Registration fee (excl. accommodation) & confirmation",
  },
  {
    id: 3,
    label: "Payment Proof",
    desc: "Upload screenshot, UTR ID & Transaction ID",
  },
] as const;

export default function RegistrationModal() {
  const {
    user,
    registration,
    config,
    registerModalOpen,
    closeModals,
    openLogin,
    setRegistration,
    refreshAuth,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step I fields (branch & year of study removed per request)
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [enrollmentNo, setEnrollmentNo] = useState("");
  const [cityState, setCityState] = useState("");
  const [idCard, setIdCard] = useState<UploadedImageState | null>(null);
  const [uploadingIdCard, setUploadingIdCard] = useState(false);
  const [idCardStatus, setIdCardStatus] = useState<string | null>(null);

  // Step II fields
  const [feePaidConfirmed, setFeePaidConfirmed] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Step III fields
  const [paymentProof, setPaymentProof] = useState<UploadedImageState | null>(
    null
  );
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofStatus, setProofStatus] = useState<string | null>(null);
  const [utrId, setUtrId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [paymentApp, setPaymentApp] = useState("");
  const [paymentDate, setPaymentDate] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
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
    if (!registerModalOpen) return;
    setError(null);
    setSubmittedSuccess(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "auto" });

    if (!registration && user) {
      setFullName(user.name || "");
      setPhone(user.phone || "");
      setStep(1);
    }
  }, [registerModalOpen, registration, user]);

  // Smoothly return to top when switching registration steps
  useEffect(() => {
    if (!registerModalOpen) return;
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, registerModalOpen]);

  const collegeBlocked = isBlockedIterSoaCollege(collegeName);

  const handleUpload = async (
    file: File,
    kind: "id-cards" | "payment-proofs"
  ) => {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(
        `Image is ${(file.size / (1024 * 1024)).toFixed(2)} MB, which exceeds the 1 MB limit.`
      );
      trackEvent("upload_error", { kind, reason: "too_large" });
      return;
    }

    const setter =
      kind === "id-cards" ? setUploadingIdCard : setUploadingProof;
    const statusSetter =
      kind === "id-cards" ? setIdCardStatus : setProofStatus;
    setter(true);
    statusSetter("Uploading to ImageKit...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);

      const res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to upload image.");
        trackEvent("upload_error", { kind, reason: "server_error" });
        return;
      }

      const uploaded: UploadedImageState = {
        imagekitUrl: data.imagekitUrl,
        imagekitFileId: data.imagekitFileId ?? null,
        previewUrl: data.previewUrl || data.imagekitUrl,
      };

      if (kind === "id-cards") setIdCard(uploaded);
      else setPaymentProof(uploaded);
      trackEvent("upload_success", { kind });
    } catch (err) {
      trackEvent("upload_error", { kind, reason: "network_error" });
      setError(
        err instanceof Error
          ? err.message
          : "Upload failed due to a network error. Please try again."
      );
    } finally {
      setter(false);
      statusSetter(null);
    }
  };

  const validateStep1 = (): boolean => {
    setError(null);
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return false;
    }
    const phoneCheck = phoneSchema.safeParse(phone);
    if (!phoneCheck.success) {
      setError(
        phoneCheck.error.issues[0]?.message || "Enter a valid phone number."
      );
      return false;
    }
    if (collegeName.trim().length < 2) {
      setError("Please enter your college name.");
      return false;
    }
    if (isBlockedIterSoaCollege(collegeName)) {
      setError(ITER_BLOCKED_MESSAGE);
      return false;
    }
    if (enrollmentNo.trim().length < 2) {
      setError("Please enter your enrollment / roll number.");
      return false;
    }
    if (!idCard?.imagekitUrl) {
      setError("Please upload an image of your Student ID card.");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setError(null);
    if (!feePaidConfirmed) {
      setError(
        "Please check the confirmation box after paying the registration fee."
      );
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (!paymentProof?.imagekitUrl) {
      setError("Please upload your payment proof screenshot.");
      return;
    }
    if (utrId.trim().length < 6) {
      setError("Please enter a valid UTR ID (at least 6 characters).");
      return;
    }
    if (transactionId.trim().length < 6) {
      setError("Please enter a valid Transaction ID (at least 6 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fullName,
          phone,
          collegeName,
          enrollmentNo,
          cityState: cityState || null,
          idCardImagekitUrl: idCard!.imagekitUrl,
          idCardImagekitFileId: idCard!.imagekitFileId,
          feePaidConfirmed,
          paymentProofImagekitUrl: paymentProof.imagekitUrl,
          paymentProofImagekitFileId: paymentProof.imagekitFileId,
          utrId,
          transactionId,
          paymentApp: paymentApp || null,
          paymentDate: paymentDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit registration.");
        return;
      }

      setRegistration(data.registration);
      setSubmittedSuccess(true);
      trackEvent("register_submitted");
      await refreshAuth();
    } catch {
      setError("Network error while submitting registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(config.upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const showStatusView = Boolean(registration);
  const isFinalized =
    registration?.status === "accepted" || registration?.status === "rejected";

  return (
    <AnimatePresence>
      {registerModalOpen && (
        <motion.div
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label="NES 2027 Registration"
          initial={{ y: "100%", opacity: 0.96 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.96 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[1000] flex h-[100dvh] flex-col overflow-hidden bg-nes-emerald text-nes-ivory will-change-transform"
        >
          {/* Decorative background accents clipped cleanly to viewport */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/linedraw.svg"
              alt=""
              aria-hidden="true"
              className="absolute -top-24 -right-24 w-72 rotate-[110deg] opacity-25"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/linedraw.svg"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-24 -left-24 w-72 opacity-20"
            />
          </div>

          {/* Top Bar */}
          <header className="relative z-20 shrink-0 border-b border-nes-border/70 bg-nes-dark/90 backdrop-blur-md">
            <div className="flex items-center justify-between px-6 py-4 lg:px-12">
              <div className="flex items-center gap-3 font-helveticaNeue">
                <span className="h-2.5 w-2.5 rounded-full bg-nes-green" />
                <span className="text-xs font-medium uppercase tracking-[0.25em] text-nes-gold">
                  NES 2027 •{" "}
                  {showStatusView ? "Registration Pass Status" : "Registration"}
                </span>
              </div>

              <button
                type="button"
                onClick={closeModals}
                aria-label="Close registration screen"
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
          {/* Full-screen 2-column layout */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto grid min-h-full w-full max-w-[1440px] grid-cols-1 items-start gap-8 px-6 py-6 lg:grid-cols-12 lg:px-12 lg:py-8"
          >
            {/* Left Editorial / Step Navigation Column */}
            <aside className="space-y-8 lg:sticky lg:top-28 lg:col-span-5">
              <div className="space-y-4">
                <p className="font-bodoniseventytwo text-2xl lowercase text-nes-gold sm:text-3xl">
                  {showStatusView
                    ? "your official entry"
                    : "claim your seat"}
                </p>
                <h1 className="font-humaneMedium text-[clamp(4.2rem,10vw,8.5rem)] uppercase leading-[0.82] tracking-tight text-nes-ivory">
                  {showStatusView ? (
                    <>
                      Status:{" "}
                      <span
                        className={
                          registration?.status === "accepted"
                            ? "text-nes-green"
                            : registration?.status === "rejected"
                            ? "text-red-400"
                            : "text-nes-gold"
                        }
                      >
                        {registration?.status}
                      </span>
                    </>
                  ) : (
                    <>
                      Register <br />
                      for <span className="text-nes-gold">NES 2027</span>
                    </>
                  )}
                </h1>
                <p className="max-w-md font-helveticaNeue text-sm uppercase leading-relaxed tracking-wide text-nes-muted">
                  {showStatusView
                    ? isFinalized
                      ? "This registration decision is finalized. Any status changes can only be made directly from the database."
                      : "Your submission is queued for verification by the NES 2027 Registration Team."
                    : "Complete all 3 steps to lock your summit pass. Note that the registration fee excludes accommodation."}
                </p>
              </div>

              {!showStatusView && (
                <div className="space-y-3 font-helveticaNeue">
                  {STEPS.map((s) => {
                    const active = step === s.id;
                    const done = step > s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          if (s.id < step) setStep(s.id as 1 | 2 | 3);
                        }}
                        className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-nes-gold bg-nes-dark/90 text-nes-ivory shadow-lg"
                            : done
                            ? "border-nes-green/60 bg-nes-dark/50 text-emerald-200"
                            : "border-nes-border/60 bg-nes-dark/25 text-nes-muted"
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            active
                              ? "bg-nes-gold text-nes-dark"
                              : done
                              ? "bg-nes-green text-nes-dark"
                              : "border border-nes-border text-nes-muted"
                          }`}
                        >
                          {done ? <FiCheck size={16} /> : s.id}
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest">
                            Step 0{s.id} • {s.label}
                          </p>
                          <p className="mt-0.5 text-xs text-nes-muted">
                            {s.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="hidden items-center gap-4 pt-2 lg:flex">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/circlerotation.svg"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="nes-spin-12s pointer-events-none h-20 w-20 opacity-90"
                />
                <div className="font-helveticaNeue text-xs uppercase tracking-[0.2em] text-nes-muted">
                  <p className="text-nes-ivory">NIT Rourkela</p>
                  <p className="mt-1 text-nes-gold">
                    ITER / SOA Students Not Eligible
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Full Interactive Card */}
            <div className="lg:col-span-7">
              <div className="rounded-[32px] border border-nes-border bg-nes-dark/95 p-6 font-helveticaNeue shadow-2xl sm:p-10">
                {!user ? (
                  <div className="space-y-6 py-12 text-center">
                    <h2 className="font-humaneMedium text-6xl uppercase leading-none text-nes-ivory">
                      Login <span className="text-nes-gold">Required</span>
                    </h2>
                    <p className="mx-auto max-w-md text-sm text-nes-muted">
                      You need to sign in with Google before registering for NES
                      2027.
                    </p>
                    <button
                      type="button"
                      onClick={openLogin}
                      className="rounded-full bg-nes-gold px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-nes-dark transition hover:brightness-110"
                    >
                      Sign In with Google
                    </button>
                  </div>
                ) : showStatusView && registration ? (
                  <div className="space-y-6">
                    {submittedSuccess && (
                      <div className="flex items-center gap-3 rounded-2xl border border-nes-green/50 bg-nes-green/15 px-4 py-3 text-sm text-emerald-200">
                        <FiCheckCircle size={18} className="shrink-0" />
                        Registration submitted successfully! Our registration
                        team will verify your payment shortly.
                      </div>
                    )}

                    <div
                      className={`rounded-2xl border p-6 ${
                        registration.status === "accepted"
                          ? "border-nes-green/50 bg-nes-green/10"
                          : registration.status === "rejected"
                          ? "border-red-400/50 bg-red-500/10"
                          : "border-nes-gold/50 bg-nes-gold/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs uppercase tracking-widest text-nes-muted">
                            Application Status
                          </p>
                          <p
                            className={`mt-1 flex items-center gap-2 text-3xl font-bold uppercase tracking-wide ${
                              registration.status === "accepted"
                                ? "text-nes-green"
                                : registration.status === "rejected"
                                ? "text-red-300"
                                : "text-nes-gold"
                            }`}
                          >
                            {isFinalized && <FiLock size={22} />}
                            {registration.status}
                          </p>
                        </div>
                        <div className="text-right text-xs text-nes-muted">
                          <p className="text-sm font-semibold text-nes-ivory">
                            Fee: ₹{registration.registration_fee}
                          </p>
                          <p className="mt-0.5">
                            Submitted:{" "}
                            {new Date(registration.created_at).toLocaleString(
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
                      </div>

                      {registration.reviewed_at && (
                        <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs text-nes-muted">
                          <p className="text-nes-ivory">
                            Reviewed by{" "}
                            <span className="font-semibold text-nes-gold">
                              {registration.reviewer?.name ||
                                "Registration Team"}
                            </span>
                            {registration.reviewer?.email
                              ? ` (${registration.reviewer.email})`
                              : ""}
                          </p>
                          <p className="mt-0.5">
                            On{" "}
                            {new Date(registration.reviewed_at).toLocaleString(
                              "en-IN",
                              {
                                timeZone: "Asia/Kolkata",
                                dateStyle: "medium",
                                timeStyle: "short",
                              }
                            )}{" "}
                            IST
                          </p>
                          {registration.review_note && (
                            <p className="mt-2 text-sm text-nes-ivory">
                              <span className="font-semibold text-nes-gold">
                                Note:{" "}
                              </span>
                              {registration.review_note}
                            </p>
                          )}
                        </div>
                      )}

                      {isFinalized && (
                        <p className="mt-4 flex items-center gap-2 text-xs text-nes-gold/90">
                          <FiLock size={13} />
                          Once accepted or rejected, registration status can
                          only be altered directly from the database.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-nes-border bg-nes-emerald/40 p-6 text-sm sm:grid-cols-2">
                      <InfoItem
                        label="Full Name"
                        value={registration.full_name}
                      />
                      <InfoItem label="Email" value={registration.email} />
                      <InfoItem label="Phone" value={registration.phone} />
                      <InfoItem
                        label="College"
                        value={registration.college_name}
                      />
                      <InfoItem
                        label="Enrollment / Roll No"
                        value={registration.enrollment_no}
                      />
                      <InfoItem
                        label="City / State"
                        value={registration.city_state || "—"}
                      />
                      <InfoItem label="UTR ID" value={registration.utr_id} />
                      <InfoItem
                        label="Transaction ID"
                        value={registration.transaction_id}
                      />
                      <InfoItem
                        label="Payment App"
                        value={registration.payment_app || "—"}
                      />
                      <InfoItem
                        label="Payment Date"
                        value={registration.payment_date || "—"}
                      />
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-red-400/50 bg-red-500/15 px-4 py-3 text-sm text-red-200">
                        <FiAlertTriangle
                          size={18}
                          className="mt-0.5 shrink-0"
                        />
                        <span>{error}</span>
                      </div>
                    )}

                    <AnimatePresence mode="wait">
                    {/* STEP 1: USER DETAILS */}
                    {step === 1 && (
                      <motion.div
                        key="step-1"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-5"
                      >
                        <div className="border-b border-nes-border/60 pb-3">
                          <h2 className="font-humaneMedium text-5xl uppercase leading-none text-nes-ivory">
                            Step 01 —{" "}
                            <span className="text-nes-gold">User Details</span>
                          </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Field label="Full Name *">
                            <input
                              type="text"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Your full name"
                              className={inputCls}
                            />
                          </Field>
                          <Field label="Email (from Google)">
                            <input
                              type="email"
                              value={user.email}
                              readOnly
                              className={`${inputCls} cursor-not-allowed opacity-70`}
                            />
                          </Field>
                          <Field label="Contact Number *">
                            <input
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="10-digit mobile number"
                              className={inputCls}
                            />
                          </Field>
                          <Field label="Enrollment / Roll No *">
                            <input
                              type="text"
                              value={enrollmentNo}
                              onChange={(e) => setEnrollmentNo(e.target.value)}
                              placeholder="e.g. 124CS0001"
                              className={inputCls}
                            />
                          </Field>
                        </div>

                        <Field label="College / University Name *">
                          <input
                            type="text"
                            value={collegeName}
                            onChange={(e) => setCollegeName(e.target.value)}
                            placeholder="e.g. NIT Rourkela"
                            className={`${inputCls} ${
                              collegeBlocked
                                ? "border-red-400 focus:border-red-400"
                                : ""
                            }`}
                          />
                          {collegeBlocked && (
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-300">
                              <FiAlertTriangle size={14} />
                              {ITER_BLOCKED_MESSAGE}
                            </p>
                          )}
                        </Field>

                        <Field label="City / State (Optional)">
                          <input
                            type="text"
                            value={cityState}
                            onChange={(e) => setCityState(e.target.value)}
                            placeholder="e.g. Rourkela, Odisha"
                            className={inputCls}
                          />
                        </Field>

                        <UploadBox
                          label="Student ID Card Image *"
                          hint="JPG, PNG, or WEBP • Max 1 MB • Uploaded to ImageKit"
                          uploading={uploadingIdCard}
                          uploadStatus={idCardStatus}
                          previewUrl={idCard?.previewUrl || null}
                          onFileSelect={(f) => handleUpload(f, "id-cards")}
                        />
                      </motion.div>
                    )}

                    {/* STEP 2: QR CODE & FEE */}
                    {step === 2 && (
                      <motion.div
                        key="step-2"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-5"
                      >
                        <div className="border-b border-nes-border/60 pb-3">
                          <h2 className="font-humaneMedium text-5xl uppercase leading-none text-nes-ivory">
                            Step 02 —{" "}
                            <span className="text-nes-gold">Payment QR</span>
                          </h2>
                        </div>

                        <div className="rounded-3xl border border-nes-gold/40 bg-gradient-to-br from-nes-emerald to-nes-dark p-7 text-center">
                          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-nes-gold">
                            Registration Fee (Excluding Accommodation)
                          </p>
                          <p className="mt-2 font-humaneMedium text-8xl leading-none text-nes-ivory">
                            ₹{config.fee}
                          </p>
                          <p className="mt-2 text-xs text-nes-muted">
                            {config.note}
                          </p>

                          <div className="mx-auto mt-6 w-fit rounded-2xl border-2 border-nes-gold/60 bg-nes-ivory p-3 shadow-xl">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={config.qrUrl}
                              alt="NES 2027 Payment QR Code"
                              className="h-56 w-56 object-contain"
                            />
                          </div>

                          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-nes-border bg-nes-dark/80 px-4 py-2 text-sm">
                            <span className="text-nes-muted">UPI ID:</span>
                            <span className="font-mono font-semibold text-nes-ivory">
                              {config.upiId}
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="ml-1 inline-flex items-center gap-1 rounded-full bg-nes-gold/20 px-2.5 py-0.5 text-xs text-nes-gold hover:bg-nes-gold hover:text-nes-dark"
                            >
                              {copiedUpi ? (
                                <>
                                  <FiCheck size={12} /> Copied
                                </>
                              ) : (
                                <>
                                  <FiCopy size={12} /> Copy
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-2 text-xs text-nes-muted">
                            Payee: {config.upiPayeeName}
                          </p>
                        </div>

                        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-nes-border bg-nes-emerald/40 p-4 transition hover:border-nes-gold">
                          <input
                            type="checkbox"
                            checked={feePaidConfirmed}
                            onChange={(e) =>
                              setFeePaidConfirmed(e.target.checked)
                            }
                            className="mt-0.5 h-5 w-5 accent-[#18A66A]"
                          />
                          <span className="text-sm leading-relaxed text-nes-ivory">
                            I confirm that I have paid the registration fee of{" "}
                            <strong className="text-nes-gold">
                              ₹{config.fee} (excluding accommodation)
                            </strong>{" "}
                            and I have the payment screenshot, UTR ID, and
                            Transaction ID ready for verification.
                          </span>
                        </label>
                      </motion.div>
                    )}

                    {/* STEP 3: PAYMENT DETAILS */}
                    {step === 3 && (
                      <motion.div
                        key="step-3"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-5"
                      >
                        <div className="border-b border-nes-border/60 pb-3">
                          <h2 className="font-humaneMedium text-5xl uppercase leading-none text-nes-ivory">
                            Step 03 —{" "}
                            <span className="text-nes-gold">Payment Proof</span>
                          </h2>
                        </div>

                        <UploadBox
                          label="Proof of Payment Screenshot *"
                          hint="Clear screenshot showing amount, UTR / Ref No & date • Max 1 MB"
                          uploading={uploadingProof}
                          uploadStatus={proofStatus}
                          previewUrl={paymentProof?.previewUrl || null}
                          onFileSelect={(f) =>
                            handleUpload(f, "payment-proofs")
                          }
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <Field label="UTR ID / Ref No *">
                            <input
                              type="text"
                              value={utrId}
                              onChange={(e) => setUtrId(e.target.value)}
                              placeholder="e.g. 436123456789"
                              className={inputCls}
                            />
                          </Field>
                          <Field label="Transaction ID *">
                            <input
                              type="text"
                              value={transactionId}
                              onChange={(e) => setTransactionId(e.target.value)}
                              placeholder="e.g. T2612251234567890"
                              className={inputCls}
                            />
                          </Field>
                          <Field label="Payment App Used">
                            <select
                              value={paymentApp}
                              onChange={(e) => setPaymentApp(e.target.value)}
                              className={inputCls}
                            >
                              <option value="">Select app</option>
                              <option value="GPay">Google Pay (GPay)</option>
                              <option value="PhonePe">PhonePe</option>
                              <option value="Paytm">Paytm</option>
                              <option value="BHIM UPI">BHIM UPI</option>
                              <option value="Amazon Pay">Amazon Pay</option>
                              <option value="Bank Transfer">
                                Bank Transfer
                              </option>
                              <option value="Other">Other</option>
                            </select>
                          </Field>
                          <Field label="Payment Date">
                            <input
                              type="date"
                              value={paymentDate}
                              onChange={(e) => setPaymentDate(e.target.value)}
                              className={inputCls}
                            />
                          </Field>
                        </div>

                        <div className="rounded-2xl border border-nes-border bg-nes-emerald/35 p-4 text-xs text-nes-muted">
                          <p className="mb-1 font-semibold uppercase tracking-wider text-nes-gold">
                            Review Summary
                          </p>
                          <p>
                            {fullName} • {collegeName} ({enrollmentNo}) • Fee: ₹
                            {config.fee} (excluding accommodation)
                          </p>
                        </div>
                      </motion.div>
                    )}
                    </AnimatePresence>

                    {/* Navigation */}
                    <div className="flex items-center justify-between gap-3 border-t border-nes-border/60 pt-5">
                      {step > 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setStep((step - 1) as 1 | 2 | 3);
                          }}
                          className="inline-flex items-center gap-2 rounded-full border border-nes-border px-6 py-3 text-xs font-medium uppercase tracking-widest text-nes-ivory transition hover:border-nes-gold"
                        >
                          <FiArrowLeft size={14} /> Back
                        </button>
                      ) : (
                        <span />
                      )}

                      {step < 3 ? (
                        <button
                          type="button"
                          disabled={
                            (step === 1 &&
                              (collegeBlocked || uploadingIdCard)) ||
                            (step === 2 && !feePaidConfirmed)
                          }
                          onClick={() => {
                            if (step === 1 && validateStep1()) {
                              trackEvent("register_step_1_done");
                              setStep(2);
                            }
                            if (step === 2 && validateStep2()) {
                              trackEvent("register_step_2_done");
                              setStep(3);
                            }
                          }}
                          className="inline-flex items-center gap-2 rounded-full bg-nes-gold px-7 py-3 text-xs font-semibold uppercase tracking-widest text-nes-dark transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Continue <FiArrowRight size={14} />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={
                            submitting || uploadingProof || collegeBlocked
                          }
                          className="inline-flex items-center gap-2 rounded-full bg-nes-green px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-nes-dark transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {submitting ? "Submitting..." : "Submit Registration"}
                        </button>
                      )}
                    </div>
                  </form>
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

const inputCls =
  "w-full rounded-xl border border-nes-border bg-nes-emerald/40 px-4 py-3 text-sm text-nes-ivory placeholder:text-nes-muted/60 focus:border-nes-gold focus:outline-none";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-widest text-nes-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-widest text-nes-muted">
        {label}
      </p>
      <p className="mt-0.5 break-all font-medium text-nes-ivory">{value}</p>
    </div>
  );
}

function UploadBox({
  label,
  hint,
  uploading,
  uploadStatus,
  sizeNote,
  previewUrl,
  onFileSelect,
}: {
  label: string;
  hint: string;
  uploading: boolean;
  uploadStatus?: string | null;
  sizeNote?: string;
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-widest text-nes-muted">
        {label}
      </span>
      <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-nes-border bg-nes-emerald/25 p-6 text-center transition hover:border-nes-gold">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelect(file);
            e.target.value = "";
          }}
        />
        {uploading ? (
          <p className="animate-pulse text-sm text-nes-gold">
            {uploadStatus || "Uploading to ImageKit..."}
          </p>
        ) : previewUrl ? (
          <div className="flex w-full flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Uploaded preview"
              className="max-h-44 rounded-xl border border-nes-border object-contain"
            />
            <span className="text-xs text-nes-green">
              Uploaded! Click to replace image
            </span>
            {sizeNote && (
              <span className="rounded-full border border-nes-gold/40 bg-nes-gold/10 px-3 py-0.5 text-[11px] text-nes-gold">
                {sizeNote}
              </span>
            )}
          </div>
        ) : (
          <>
            <FiUploadCloud size={30} className="text-nes-gold" />
            <div>
              <p className="text-sm font-medium text-nes-ivory">
                Click to upload image
              </p>
              <p className="mt-0.5 text-xs text-nes-muted">{hint}</p>
            </div>
          </>
        )}
      </label>
    </div>
  );
}
