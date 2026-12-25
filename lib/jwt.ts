import jwt, { type SignOptions } from "jsonwebtoken";
import type { UserRole } from "@/types/auth";

export interface JwtUserPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: "access" | "refresh";
}

function getAccessSecret(): string {
  const secret = process.env.ACCESS_TOKEN_SECRET?.trim();
  if (!secret) throw new Error("Missing ACCESS_TOKEN_SECRET in environment.");
  return secret;
}

function getRefreshSecret(): string {
  const secret = process.env.REFRESH_TOKEN_SECRET?.trim();
  if (!secret) throw new Error("Missing REFRESH_TOKEN_SECRET in environment.");
  return secret;
}

export function getAccessExpiry(): string {
  return process.env.ACCESS_TOKEN_EXPIRY?.trim() || "1d";
}

export function getRefreshExpiry(): string {
  return process.env.REFRESH_TOKEN_EXPIRY?.trim() || "10d";
}

export function parseExpiryToSeconds(expiry: string): number {
  const trimmed = expiry.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  const match = trimmed.match(/^(\d+)\s*([smhdw])$/i);
  if (!match) {
    return 60 * 60 * 24; // fallback: 1 day
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
    w: 604800,
  };

  return value * (multipliers[unit] ?? 86400);
}

export function signAccessToken(payload: Omit<JwtUserPayload, "type">): string {
  return jwt.sign(
    { ...payload, type: "access" } satisfies JwtUserPayload,
    getAccessSecret(),
    { expiresIn: getAccessExpiry() as SignOptions["expiresIn"] }
  );
}

export function signRefreshToken(
  payload: Omit<JwtUserPayload, "type">
): string {
  return jwt.sign(
    { ...payload, type: "refresh" } satisfies JwtUserPayload,
    getRefreshSecret(),
    { expiresIn: getRefreshExpiry() as SignOptions["expiresIn"] }
  );
}

export function verifyAccessToken(token: string): JwtUserPayload | null {
  try {
    const decoded = jwt.verify(token, getAccessSecret());
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.sub === "string" &&
      (decoded as JwtUserPayload).type === "access"
    ) {
      return decoded as JwtUserPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): JwtUserPayload | null {
  try {
    const decoded = jwt.verify(token, getRefreshSecret());
    if (
      typeof decoded === "object" &&
      decoded !== null &&
      typeof decoded.sub === "string" &&
      (decoded as JwtUserPayload).type === "refresh"
    ) {
      return decoded as JwtUserPayload;
    }
    return null;
  } catch {
    return null;
  }
}
