import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { getSessionUser, hasAnyRole } from "@/lib/auth";
import {
  buildCsvBuffer,
  buildXlsxBuffer,
  type ExportColumn,
} from "@/lib/export";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    const { user } = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const type = request.nextUrl.searchParams.get("type") || "registrations";
    const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "xlsx";

    if (type !== "users" && type !== "registrations") {
      return NextResponse.json({ error: "Invalid export type." }, { status: 400 });
    }

    if (type === "users" && !hasAnyRole(user, ["admin"])) {
      return NextResponse.json(
        { error: "Only admins can export user logins." },
        { status: 403 }
      );
    }
    if (
      type === "registrations" &&
      !hasAnyRole(user, ["admin", "registration-team"])
    ) {
      return NextResponse.json(
        { error: "Portal access required." },
        { status: 403 }
      );
    }

    const supabase = getSupabaseAdmin();
    const dateStamp = new Date().toISOString().slice(0, 10);

    let buffer: Buffer;
    let fileName: string;

    if (type === "users") {
      const { data, error } = await supabase
        .from("users")
        .select("id, name, email, phone, role, avatar_url, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        return NextResponse.json(
          { error: "Failed to fetch users for export." },
          { status: 500 }
        );
      }

      const rows = (data ?? []).map((u, idx) => ({
        sn: idx + 1,
        name: u.name,
        email: u.email,
        phone: u.phone || "Not provided",
        role: u.role,
        joinedAt: new Date(u.created_at).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        }),
        avatarUrl: u.avatar_url || "",
      }));

      const columns: ExportColumn<(typeof rows)[number]>[] = [
        { header: "S.No", key: "sn", width: 8 },
        { header: "Name", key: "name", width: 26 },
        { header: "Email", key: "email", width: 32 },
        { header: "Contact Number", key: "phone", width: 18 },
        { header: "Role", key: "role", width: 18 },
        { header: "Joined At (IST)", key: "joinedAt", width: 24 },
        { header: "Avatar URL", key: "avatarUrl", width: 42 },
      ];

      fileName = `NES-2027-Users-${dateStamp}.${format}`;
      buffer =
        format === "csv"
          ? buildCsvBuffer(columns, rows)
          : await buildXlsxBuffer("NES 2027 Users", columns, rows);
    } else {
      const { data, error } = await supabase
        .from("registrations")
        .select(
          "*, reviewer:users!registrations_reviewed_by_fkey(name, email, role)"
        )
        .order("created_at", { ascending: false });

      if (error) {
        return NextResponse.json(
          { error: "Failed to fetch registrations for export." },
          { status: 500 }
        );
      }

      const rows = (data ?? []).map((r, idx) => {
        const reviewerObj = Array.isArray(r.reviewer)
          ? r.reviewer[0]
          : r.reviewer;
        return {
          sn: idx + 1,
          status: r.status.toUpperCase(),
          fullName: r.full_name,
          email: r.email,
          phone: r.phone,
          collegeName: r.college_name,
          enrollmentNo: r.enrollment_no,
          cityState: r.city_state || "",
          fee: r.registration_fee,
          feePaid: r.fee_paid_confirmed ? "Yes" : "No",
          utrId: r.utr_id,
          transactionId: r.transaction_id,
          paymentApp: r.payment_app || "",
          paymentDate: r.payment_date || "",
          idCardUrl: r.id_card_imagekit_url || "",
          paymentProofUrl: r.payment_proof_imagekit_url || "",
          reviewedBy: reviewerObj?.name || "",
          reviewerEmail: reviewerObj?.email || "",
          reviewedAt: r.reviewed_at
            ? new Date(r.reviewed_at).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })
            : "",
          reviewNote: r.review_note || "",
          submittedAt: new Date(r.created_at).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
          }),
        };
      });

      const columns: ExportColumn<(typeof rows)[number]>[] = [
        { header: "S.No", key: "sn", width: 8 },
        { header: "Status", key: "status", width: 12 },
        { header: "Full Name", key: "fullName", width: 24 },
        { header: "Email", key: "email", width: 30 },
        { header: "Phone", key: "phone", width: 16 },
        { header: "College Name", key: "collegeName", width: 32 },
        { header: "Enrollment / Roll No", key: "enrollmentNo", width: 20 },
        { header: "City / State", key: "cityState", width: 20 },
        { header: "Fee (INR)", key: "fee", width: 12 },
        { header: "Fee Paid", key: "feePaid", width: 10 },
        { header: "UTR ID", key: "utrId", width: 22 },
        { header: "Transaction ID", key: "transactionId", width: 24 },
        { header: "Payment App", key: "paymentApp", width: 16 },
        { header: "Payment Date", key: "paymentDate", width: 16 },
        { header: "ID Card Image URL", key: "idCardUrl", width: 42 },
        { header: "Payment Proof URL", key: "paymentProofUrl", width: 42 },
        { header: "Reviewed By", key: "reviewedBy", width: 22 },
        { header: "Reviewer Email", key: "reviewerEmail", width: 28 },
        { header: "Reviewed At (IST)", key: "reviewedAt", width: 24 },
        { header: "Review Note", key: "reviewNote", width: 28 },
        { header: "Submitted At (IST)", key: "submittedAt", width: 24 },
      ];

      fileName = `NES-2027-Registrations-${dateStamp}.${format}`;
      buffer =
        format === "csv"
          ? buildCsvBuffer(columns, rows)
          : await buildXlsxBuffer("NES 2027 Registrations", columns, rows);
    }

    const contentType =
      format === "csv"
        ? "text/csv; charset=utf-8"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[GET /api/portal/export] error:", err);
    return NextResponse.json(
      { error: "Export failed." },
      { status: 500 }
    );
  }
}
