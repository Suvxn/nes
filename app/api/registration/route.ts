import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { attachAuthCookies, getSessionUser } from "@/lib/auth";
import { getRegistrationConfig } from "@/lib/config";
import { getImageKitEndpoint } from "@/lib/imagekit";
import { ConfigError, getSupabaseAdmin } from "@/lib/supabase";
import { registrationPayloadSchema } from "@/lib/validation";

export async function GET() {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("registrations")
      .select(
        "*, reviewer:users!registrations_reviewed_by_fkey(id, name, email, role)"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("[GET /api/registration] error:", error);
      return NextResponse.json(
        { error: "Failed to fetch registration." },
        { status: 500 }
      );
    }

    const response = NextResponse.json(
      { registration: data ?? null },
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

export async function POST(request: NextRequest) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "You must be logged in to register for NES 2027." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = registrationPayloadSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const fieldPath = firstIssue?.path?.join(".");
      const errorMessage = firstIssue?.message
        ? fieldPath && firstIssue.message.startsWith("Invalid input")
          ? `${fieldPath}: ${firstIssue.message}`
          : firstIssue.message
        : "Invalid registration details.";
      console.warn("[POST /api/registration] validation failed:", parsed.error.issues);
      return NextResponse.json(
        {
          error: errorMessage,
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Ensure submitted image URLs come from our configured ImageKit endpoint
    const ikEndpoint = getImageKitEndpoint();
    if (ikEndpoint) {
      if (!data.idCardImagekitUrl.startsWith(ikEndpoint)) {
        return NextResponse.json(
          { error: "Invalid Student ID card image URL. Please re-upload." },
          { status: 400 }
        );
      }
      if (!data.paymentProofImagekitUrl.startsWith(ikEndpoint)) {
        return NextResponse.json(
          { error: "Invalid payment proof image URL. Please re-upload." },
          { status: 400 }
        );
      }
    }

    const supabase = getSupabaseAdmin();
    const { fee } = getRegistrationConfig();

    const { data: existing, error: existingErr } = await supabase
      .from("registrations")
      .select("id, status, resubmission_count")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingErr) {
      console.error("[POST /api/registration] check error:", existingErr);
      return NextResponse.json(
        { error: "Database error while checking existing registration." },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.status === "accepted"
              ? "Your registration has already been accepted and can only be altered directly from the database."
              : existing.status === "rejected"
              ? "Your registration has been rejected and can only be altered directly from the database."
              : "Your registration is already submitted and pending review.",
        },
        { status: 409 }
      );
    }

    const payload = {
      user_id: user.id,
      full_name: data.fullName,
      email: user.email,
      phone: data.phone,
      college_name: data.collegeName,
      enrollment_no: data.enrollmentNo,
      city_state: data.cityState || null,
      id_card_imagekit_url: data.idCardImagekitUrl,
      id_card_imagekit_file_id: data.idCardImagekitFileId || null,
      registration_fee: fee,
      fee_paid_confirmed: data.feePaidConfirmed,
      payment_proof_imagekit_url: data.paymentProofImagekitUrl,
      payment_proof_imagekit_file_id: data.paymentProofImagekitFileId || null,
      utr_id: data.utrId,
      transaction_id: data.transactionId,
      payment_app: data.paymentApp || null,
      payment_date: data.paymentDate || null,
      status: "pending" as const,
      review_note: null,
      reviewed_by: null,
      reviewed_at: null,
      resubmission_count: 0,
    };

    const { data: savedRecord, error: insertErr } = await supabase
      .from("registrations")
      .insert(payload)
      .select(
        "*, reviewer:users!registrations_reviewed_by_fkey(id, name, email, role)"
      )
      .single();

    if (insertErr || !savedRecord) {
      console.error("[POST /api/registration] insert error:", insertErr);
      return NextResponse.json(
        { error: "Failed to submit registration." },
        { status: 500 }
      );
    }

    // Keep user profile phone synced
    if (user.phone !== data.phone) {
      await supabase
        .from("users")
        .update({ phone: data.phone })
        .eq("id", user.id);
    }

    const response = NextResponse.json(
      { registration: savedRecord },
      { status: 201 }
    );
    if (refreshed) attachAuthCookies(response, user);
    return response;
  } catch (err) {
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[POST /api/registration] unexpected:", err);
    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}
