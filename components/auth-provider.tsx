"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type {
  AppUser,
  RegistrationConfig,
  RegistrationRecord,
} from "@/types/auth";
import { trackEvent } from "@/lib/analytics";

interface AuthContextValue {
  user: AppUser | null;
  registration: RegistrationRecord | null;
  config: RegistrationConfig;
  loading: boolean;
  authBanner: { type: "error" | "info" | "success"; message: string } | null;
  loginModalOpen: boolean;
  registerModalOpen: boolean;
  clearAuthBanner: () => void;
  openLogin: () => void;
  openRegister: () => void;
  closeModals: () => void;
  refreshAuth: () => Promise<void>;
  setUser: (user: AppUser | null) => void;
  setRegistration: (reg: RegistrationRecord | null) => void;
  logout: () => Promise<void>;
  startGoogleLogin: (nextPath?: string) => void;
}

const DEFAULT_CONFIG: RegistrationConfig = {
  fee: 499,
  currency: "INR",
  qrUrl: "/payment-qr-placeholder.svg",
  upiId: "ecell.nitr@sbi",
  upiPayeeName: "E-Cell NIT Rourkela",
  note: "Registration fee excludes accommodation. Accommodation passes (if required) are billed separately.",
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [registration, setRegistration] = useState<RegistrationRecord | null>(
    null
  );
  const [config, setConfig] = useState<RegistrationConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [authBanner, setAuthBanner] = useState<{
    type: "error" | "info" | "success";
    message: string;
  } | null>(null);

  const [configLoaded, setConfigLoaded] = useState(false);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      setUser(data.user ?? null);
      setRegistration(data.registration ?? null);
      if (data.configError) {
        setAuthBanner({ type: "error", message: data.configError });
      }
    } catch {
      setUser(null);
      setRegistration(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Fetch registration fee/QR config lazily when the registration modal opens
  useEffect(() => {
    if (!registerModalOpen || configLoaded) return;
    setConfigLoaded(true);
    fetch("/api/config/registration", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.fee === "number") {
          setConfig(data);
        }
      })
      .catch(() => {});
  }, [registerModalOpen, configLoaded]);

  // Read OAuth redirect query params safely on client (no useSearchParams Suspense needed)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const authParam = url.searchParams.get("auth");
    const authError = url.searchParams.get("authError");
    let modified = false;

    if (authError) {
      setAuthBanner({ type: "error", message: authError });
      setLoginModalOpen(true);
      url.searchParams.delete("authError");
      modified = true;
    } else if (authParam === "complete-profile") {
      setAuthBanner({
        type: "info",
        message: "Signed in with Google! Please add your contact number to continue.",
      });
      setLoginModalOpen(true);
      url.searchParams.delete("auth");
      modified = true;
    } else if (authParam === "required") {
      setAuthBanner({
        type: "info",
        message: "Please sign in with Google to access that page.",
      });
      setLoginModalOpen(true);
      url.searchParams.delete("auth");
      modified = true;
    } else if (authParam === "success") {
      setAuthBanner({
        type: "success",
        message: "Welcome back! You are signed in.",
      });
      url.searchParams.delete("auth");
      modified = true;
    }

    if (modified) {
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }, []);

  // Lock html/body scroll & pause Lenis cleanly when any full-screen card is open
  useEffect(() => {
    const isOpen = loginModalOpen || registerModalOpen;
    if (!isOpen) return;

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.dataset.nesModalOpen = "true";

    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      delete document.documentElement.dataset.nesModalOpen;
    };
  }, [loginModalOpen, registerModalOpen]);

  // ESC closes open modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLoginModalOpen(false);
        setRegisterModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openLogin = useCallback(() => {
    trackEvent("login_modal_open");
    setRegisterModalOpen(false);
    setLoginModalOpen(true);
  }, []);

  const openRegister = useCallback(() => {
    if (!user) {
      setAuthBanner({
        type: "info",
        message: "Please sign in with Google before registering for NES 2027.",
      });
      trackEvent("login_modal_open", { source: "register_gate" });
      setRegisterModalOpen(false);
      setLoginModalOpen(true);
      return;
    }
    trackEvent("register_modal_open");
    setLoginModalOpen(false);
    setRegisterModalOpen(true);
  }, [user]);

  const closeModals = useCallback(() => {
    setLoginModalOpen(false);
    setRegisterModalOpen(false);
  }, []);

  const clearAuthBanner = useCallback(() => setAuthBanner(null), []);

  const startGoogleLogin = useCallback((nextPath?: string) => {
    trackEvent("google_login_click");
    const target = nextPath || window.location.pathname || "/";
    window.location.href = `/api/auth/google?next=${encodeURIComponent(target)}`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      setRegistration(null);
      setLoginModalOpen(false);
      setRegisterModalOpen(false);
      setAuthBanner(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        registration,
        config,
        loading,
        authBanner,
        loginModalOpen,
        registerModalOpen,
        clearAuthBanner,
        openLogin,
        openRegister,
        closeModals,
        refreshAuth,
        setUser,
        setRegistration,
        logout,
        startGoogleLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return ctx;
}
