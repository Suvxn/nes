import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIES, getSiteOrigin } from "@/lib/config";
import { attachAuthCookies, isSecureCookie } from "@/lib/auth";
import {
  ConfigError,
  getSupabaseAdmin,
  getSupabaseUrlAndAnon,
} from "@/lib/supabase";
import { sanitizeRedirectPath } from "@/lib/validation";
import type { AppUser } from "@/types/auth";

interface SupabaseTokenResponse {
  access_token: string;
  user?: {
    id: string;
    email?: string;
    phone?: string;
    user_metadata?: {
      full_name?: string;
      name?: string;
      avatar_url?: string;
      picture?: string;
      phone?: string;
      phone_number?: string;
    };
  };
  error_description?: string;
  msg?: string;
}

export async function GET(request: NextRequest) {
  const origin = getSiteOrigin(request.url, request.headers);
  const nextPath = sanitizeRedirectPath(
    request.cookies.get(AUTH_COOKIES.oauthNext)?.value
  );

  const errorRedirect = (reason: string) => {
    const target = new URL(origin);
    target.searchParams.set("authError", reason);
    const res = NextResponse.redirect(target.toString());
    res.cookies.set(AUTH_COOKIES.pkceVerifier, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 0,
    });
    res.cookies.set(AUTH_COOKIES.oauthNext, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 0,
    });
    return res;
  };

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return errorRedirect(
      request.nextUrl.searchParams.get("error_description") || oauthError
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const codeVerifier = request.cookies.get(AUTH_COOKIES.pkceVerifier)?.value;

  if (!code || !codeVerifier) {
    return errorRedirect("Missing authorization code or expired login session. Please try again.");
  }

  try {
    const { url: supabaseUrl, anonKey } = getSupabaseUrlAndAnon();

    const tokenRes = await fetch(
      `${supabaseUrl}/auth/v1/token?grant_type=pkce`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
        },
        body: JSON.stringify({
          auth_code: code,
          code_verifier: codeVerifier,
        }),
      }
    );

    const tokenData = (await tokenRes.json()) as SupabaseTokenResponse;
    if (!tokenRes.ok || !tokenData.user?.id || !tokenData.user?.email) {
      return errorRedirect(
        tokenData.error_description ||
          tokenData.msg ||
          "Google authentication could not be verified."
      );
    }

    const supaUser = tokenData.user;
    const meta = supaUser.user_metadata ?? {};
    const displayName =
      meta.full_name || meta.name || supaUser.email!.split("@")[0];
    const avatarUrl = meta.avatar_url || meta.picture || null;
    const googlePhone =
      supaUser.phone?.trim() ||
      meta.phone?.trim() ||
      meta.phone_number?.trim() ||
      null;

    const supabase = getSupabaseAdmin();

    // Check existing user so we NEVER overwrite their role or previously saved phone
    const { data: existingUser, error: selectError } = await supabase
      .from("users")
      .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
      .eq("id", supaUser.id)
      .maybeSingle();

    if (selectError) {
      console.error("[auth/callback] select user error:", selectError);
      return errorRedirect(
        `Database error (${selectError.code || "unknown"}): ${selectError.message}`
      );
    }

    let appUser: AppUser;

    if (existingUser) {
      const { data: updated, error: updateError } = await supabase
        .from("users")
        .update({
          name: displayName,
          email: supaUser.email!,
          avatar_url: avatarUrl ?? existingUser.avatar_url,
          phone: existingUser.phone || googlePhone || null,
        })
        .eq("id", supaUser.id)
        .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
        .single();

      if (updateError || !updated) {
        console.error("[auth/callback] update user error:", updateError);
        return errorRedirect("Could not sync user profile.");
      }
      appUser = updated as AppUser;
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("users")
        .insert({
          id: supaUser.id,
          name: displayName,
          email: supaUser.email!,
          avatar_url: avatarUrl,
          phone: googlePhone,
          role: "user",
        })
        .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
        .single();

      if (insertError || !inserted) {
        console.error("[auth/callback] insert user error:", insertError);
        return errorRedirect("Could not create user account.");
      }
      appUser = inserted as AppUser;
    }

    const redirectTarget = new URL(nextPath, origin);
    redirectTarget.searchParams.set(
      "auth",
      appUser.phone ? "success" : "complete-profile"
    );

    const response = NextResponse.redirect(redirectTarget.toString());
    attachAuthCookies(response, appUser);

    // Clear temporary PKCE cookies
    response.cookies.set(AUTH_COOKIES.pkceVerifier, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 0,
    });
    response.cookies.set(AUTH_COOKIES.oauthNext, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureCookie(),
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (err) {
    console.error("[auth/callback] unexpected error:", err);
    if (err instanceof ConfigError) {
      return errorRedirect(err.message);
    }
    return errorRedirect("Authentication failed due to a server error.");
  }
}
