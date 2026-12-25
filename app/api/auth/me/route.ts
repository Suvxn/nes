import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { attachAuthCookies, getSessionUser } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const { user, refreshed } = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { user: null, registration: null },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: registration } = await supabase
      .from("registrations")
      .select(
        "*, reviewer:users!registrations_reviewed_by_fkey(id, name, email, role)"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    const response = NextResponse.json(
      { user, registration: registration ?? null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );

    if (refreshed) {
      attachAuthCookies(response, user);
    }

    return response;
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ConfigError) {
      return NextResponse.json(
        { user: null, registration: null, configError: err.message },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("[auth/me] error:", err);
    return NextResponse.json(
      { user: null, registration: null, error: "Session check failed." },
      { status: 500 }
    );
  }
}
