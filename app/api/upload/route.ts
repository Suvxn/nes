import { NextRequest, NextResponse } from "next/server";
import { attachAuthCookies, getSessionUser } from "@/lib/auth";
import { uploadToImageKit } from "@/lib/imagekit";
import { ConfigError } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const { user, refreshed } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please log in before uploading documents." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind");

    if (kind !== "id-cards" && kind !== "payment-proofs") {
      return NextResponse.json(
        { error: "Invalid upload category." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadToImageKit({
      buffer,
      declaredMime: file.type,
      folder: kind,
      userId: user.id,
    });

    const response = NextResponse.json(result, { status: 201 });
    if (refreshed) {
      attachAuthCookies(response, user);
    }
    return response;
  } catch (err) {
    if (err instanceof ConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("[api/upload] error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "ImageKit upload failed. Please try again.",
      },
      { status: 400 }
    );
  }
}
