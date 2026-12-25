import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookies, getSessionUser } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";
import { phoneSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in to update your contact number." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = phoneSchema.safeParse(body?.phone);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid phone number." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: updated, error } = await supabase
      .from("users")
      .update({ phone: parsed.data })
      .eq("id", user.id)
      .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Could not save contact number." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ user: updated });
    if (refreshed) {
      attachAuthCookies(response, updated);
    }
    return response;
  } catch (err) {
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[auth/phone] error:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
