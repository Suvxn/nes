import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookies, getSessionUser, hasAnyRole } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";
import { reviewRegistrationSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAnyRole(user, ["admin", "registration-team"])) {
      return NextResponse.json(
        { error: "Portal access required." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = reviewRegistrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Once accepted or rejected, status can ONLY be altered directly from the database.
    const { data: existing, error: findErr } = await supabase
      .from("registrations")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !existing) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 }
      );
    }

    if (existing.status === "accepted" || existing.status === "rejected") {
      return NextResponse.json(
        {
          error: `This registration is already ${existing.status}. Once accepted or rejected, it can only be altered directly from the Supabase database.`,
        },
        { status: 403 }
      );
    }

    const { data: updated, error } = await supabase
      .from("registrations")
      .update({
        status: parsed.data.status,
        review_note: parsed.data.reviewNote?.trim() || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("status", "pending")
      .select(
        "*, user:users!registrations_user_id_fkey(id, name, email, avatar_url, role), reviewer:users!registrations_reviewed_by_fkey(id, name, email, role)"
      )
      .single();

    if (error || !updated) {
      console.error("[PATCH registration status] error:", error);
      return NextResponse.json(
        { error: error?.message || "Could not update registration status." },
        { status: 409 }
      );
    }

    const response = NextResponse.json({ registration: updated });
    if (refreshed) attachAuthCookies(response, user);
    return response;
  } catch (err) {
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
