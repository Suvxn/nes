import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookies, getSessionUser, hasAnyRole } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";
import { roleUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!hasAnyRole(user, ["admin"])) {
      return NextResponse.json(
        { error: "Only admins can update user roles." },
        { status: 403 }
      );
    }

    const { id: targetUserId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = roleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid role." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: targetUser, error: findErr } = await supabase
      .from("users")
      .select("id, role, email")
      .eq("id", targetUserId)
      .maybeSingle();

    if (findErr || !targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (targetUser.role === "admin") {
      return NextResponse.json(
        {
          error:
            "Admin role cannot be altered from the portal. Update it directly in the Supabase database.",
        },
        { status: 403 }
      );
    }

    const { data: updated, error: updateErr } = await supabase
      .from("users")
      .update({ role: parsed.data.role })
      .eq("id", targetUserId)
      .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
      .single();

    if (updateErr || !updated) {
      console.error("[PATCH role] error:", updateErr);
      return NextResponse.json(
        { error: updateErr?.message || "Failed to update user role." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ user: updated });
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
