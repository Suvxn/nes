import type { RegistrationConfig } from "@/types/auth";

export const AUTH_COOKIES = {
  accessToken: "nes_access_token",
  refreshToken: "nes_refresh_token",
  pkceVerifier: "nes_pkce_verifier",
  oauthNext: "nes_oauth_next",
} as const;

export const MAX_IMAGE_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function getRegistrationConfig(): RegistrationConfig {
  const rawFee = Number(process.env.REGISTRATION_FEE ?? 499);
  const fee = Number.isFinite(rawFee) && rawFee > 0 ? Math.round(rawFee) : 499;

  return {
    fee,
    currency: "INR",
    qrUrl:
      process.env.REGISTRATION_QR_URL?.trim() || "/payment-qr-placeholder.svg",
    upiId: process.env.UPI_ID?.trim() || "ecell.nitr@sbi",
    upiPayeeName:
      process.env.UPI_PAYEE_NAME?.trim() || "E-Cell NIT Rourkela",
    note: "Registration fee excludes accommodation. Accommodation passes (if required) are billed separately.",
  };
}

export function getSiteOrigin(requestUrl: string, headers: Headers): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const forwardedHost = headers.get("x-forwarded-host");
  const forwardedProto = headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }

  return new URL(requestUrl).origin;
}
