import { connection, NextResponse } from "next/server";
import { getRegistrationConfig } from "@/lib/config";

export async function GET() {
  await connection();
  return NextResponse.json(getRegistrationConfig(), {
    headers: { "Cache-Control": "no-store" },
  });
}
