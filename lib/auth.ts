import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { AUTH_COOKIES } from "@/lib/config";
import {
  getAccessExpiry,
  getRefreshExpiry,
  parseExpiryToSeconds,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { AppUser, UserRole } from "@/types/auth";

export function isSecureCookie(): boolean {
  return process.env.NODE_ENV === "production";
}

export function attachAuthCookies(
  response: NextResponse,
  user: Pick<AppUser, "id" | "email" | "role">
) {
  const payload = { sub: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  response.cookies.set(AUTH_COOKIES.accessToken, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: parseExpiryToSeconds(getAccessExpiry()),
  });

  response.cookies.set(AUTH_COOKIES.refreshToken, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: parseExpiryToSeconds(getRefreshExpiry()),
  });
}

export function clearAuthCookies(response: NextResponse) {
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(AUTH_COOKIES.accessToken, "", base);
  response.cookies.set(AUTH_COOKIES.refreshToken, "", base);
  response.cookies.set(AUTH_COOKIES.pkceVerifier, "", base);
  response.cookies.set(AUTH_COOKIES.oauthNext, "", base);
}

export interface SessionResult {
  user: AppUser | null;
  refreshed: boolean;
}

export async function getSessionUser(): Promise<SessionResult> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIES.accessToken)?.value;
  const refreshToken = cookieStore.get(AUTH_COOKIES.refreshToken)?.value;

  let userId: string | null = null;
  let refreshed = false;

  if (accessToken) {
    const decoded = verifyAccessToken(accessToken);
    if (decoded?.sub) {
      userId = decoded.sub;
    }
  }

  if (!userId && refreshToken) {
    const decoded = verifyRefreshToken(refreshToken);
    if (decoded?.sub) {
      userId = decoded.sub;
      refreshed = true;
    }
  }

  if (!userId) {
    return { user: null, refreshed: false };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return { user: null, refreshed: false };
  }

  return { user: data as AppUser, refreshed };
}

export function hasAnyRole(user: AppUser | null, roles: UserRole[]): boolean {
  if (!user) return false;
  return roles.includes(user.role);
}
