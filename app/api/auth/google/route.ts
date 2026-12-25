import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIES, getSiteOrigin } from "@/lib/config";
import { isSecureCookie } from "@/lib/auth";
import { ConfigError, getSupabaseUrlAndAnon } from "@/lib/supabase";
import { sanitizeRedirectPath } from "@/lib/validation";

function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function GET(request: NextRequest) {
  try {
    const { url: supabaseUrl } = getSupabaseUrlAndAnon();
    const origin = getSiteOrigin(request.url, request.headers);
    const callbackUrl = `${origin}/api/auth/callback`;
    const nextPath = sanitizeRedirectPath(
      request.nextUrl.searchParams.get("next")
    );

    // PKCE verifier & S256 challenge
    const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
    const codeChallenge = base64UrlEncode(
      crypto.createHash("sha256").update(codeVerifier).digest()
    );

    const authorizeUrl = new URL(`${supabaseUrl}/auth/v1/authorize`);
    authorizeUrl.searchParams.set("provider", "google");
    authorizeUrl.searchParams.set("redirect_to", callbackUrl);
    authorizeUrl.searchParams.set("code_challenge", codeChallenge);
    authorizeUrl.searchParams.set("code_challenge_method", "s256");
    authorizeUrl.searchParams.set("prompt", "select_account");

    const response = NextResponse.redirect(authorizeUrl.toString());

    response.cookies.set(AUTH_COOKIES.pkceVerifier, codeVerifier, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 600, // 10 minutes
    });

    response.cookies.set(AUTH_COOKIES.oauthNext, nextPath, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (err) {
    const message =
      err instanceof ConfigError
        ? err.message
        : "Failed to initiate Google login.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
