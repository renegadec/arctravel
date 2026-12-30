import { NextRequest, NextResponse } from "next/server";
import { isStaffAuthed } from "@/lib/staff-auth";
import { validateFlightMarkupTiers } from "@/lib/flight-markup";
import {
  getFlightMarkupTiers,
  saveFlightMarkupTiers,
} from "@/lib/flight-markup-settings";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isStaffAuthed(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tiers = await getFlightMarkupTiers();
  return NextResponse.json({ tiers });
}

export async function PUT(request: NextRequest) {
  if (!isStaffAuthed(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const result = validateFlightMarkupTiers(body?.tiers);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const saved = await saveFlightMarkupTiers(result.tiers);
  if (!saved) {
    return NextResponse.json(
      { error: "Database not configured or unavailable." },
      { status: 503 }
    );
  }

  return NextResponse.json({ success: true, tiers: result.tiers });
}
