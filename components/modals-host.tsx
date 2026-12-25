"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useAuth } from "./auth-provider";

const AuthModal = dynamic(() => import("./auth-modal"), { ssr: false });
const RegistrationModal = dynamic(() => import("./registration-modal"), {
  ssr: false,
});

export default function ModalsHost() {
  const { loginModalOpen, registerModalOpen } = useAuth();
  const [mountAuth, setMountAuth] = useState(false);
  const [mountReg, setMountReg] = useState(false);

  // Lazy-download modal chunks only on first open, then keep mounted for smooth exit animations
  useEffect(() => {
    if (loginModalOpen) setMountAuth(true);
  }, [loginModalOpen]);

  useEffect(() => {
    if (registerModalOpen) setMountReg(true);
  }, [registerModalOpen]);

  return (
    <>
      {mountAuth && <AuthModal />}
      {mountReg && <RegistrationModal />}
    </>
  );
}
