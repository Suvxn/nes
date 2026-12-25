import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { attachAuthCookies, getSessionUser, hasAnyRole } from "@/lib/auth";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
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

    const search =
      request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const statusFilter =
      request.nextUrl.searchParams.get("status")?.trim() || "all";

    const supabase = getSupabaseAdmin();
    const { data: allRows, error } = await supabase
      .from("registrations")
      .select(
        "*, user:users!registrations_user_id_fkey(id, name, email, avatar_url, role), reviewer:users!registrations_reviewed_by_fkey(id, name, email, role)"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[GET /api/portal/registrations] error:", error);
      return NextResponse.json(
        { error: "Failed to fetch registrations." },
        { status: 500 }
      );
    }

    const records = allRows ?? [];
    const stats = {
      total: records.length,
      pending: records.filter((r) => r.status === "pending").length,
      accepted: records.filter((r) => r.status === "accepted").length,
      rejected: records.filter((r) => r.status === "rejected").length,
    };

    let filtered = records;
    if (
      statusFilter === "pending" ||
      statusFilter === "accepted" ||
      statusFilter === "rejected"
    ) {
      filtered = filtered.filter((r) => r.status === statusFilter);
    }

    if (search) {
      filtered = filtered.filter((r) =>
        [
          r.full_name,
          r.email,
          r.phone,
          r.college_name,
          r.enrollment_no,
          r.utr_id,
          r.transaction_id,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(search))
      );
    }

    const response = NextResponse.json(
      { registrations: filtered, stats },
      { headers: { "Cache-Control": "no-store" } }
    );
    if (refreshed) attachAuthCookies(response, user);
    return response;
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
