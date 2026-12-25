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
    if (!hasAnyRole(user, ["admin"])) {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const roleFilter = request.nextUrl.searchParams.get("role")?.trim() || "all";

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("users")
      .select("id, name, email, avatar_url, phone, role, created_at, updated_at")
      .order("created_at", { ascending: false });

    if (
      roleFilter === "user" ||
      roleFilter === "registration-team" ||
      roleFilter === "admin"
    ) {
      query = query.eq("role", roleFilter);
    }

    const { data, error } = await query;
    if (error) {
      console.error("[GET /api/portal/users] error:", error);
      return NextResponse.json(
        { error: "Failed to fetch users." },
        { status: 500 }
      );
    }

    const allUsers = data ?? [];
    const filtered = search
      ? allUsers.filter(
          (u) =>
            u.name?.toLowerCase().includes(search) ||
            u.email?.toLowerCase().includes(search) ||
            u.phone?.toLowerCase().includes(search)
        )
      : allUsers;

    const stats = {
      total: allUsers.length,
      admins: allUsers.filter((u) => u.role === "admin").length,
      registrationTeam: allUsers.filter((u) => u.role === "registration-team")
        .length,
      standardUsers: allUsers.filter((u) => u.role === "user").length,
    };

    const response = NextResponse.json(
      { users: filtered, stats },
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
