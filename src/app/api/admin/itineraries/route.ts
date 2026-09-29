import { NextRequest, NextResponse } from "next/server";
import { isStaffAuthed } from "@/lib/staff-auth";
import { adminListItineraries, sanitizeItinerary, upsertItinerary } from "@/lib/stores/itineraries";

export async function GET(req: NextRequest) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const itineraries = await adminListItineraries();
  if (!itineraries) {
    return NextResponse.json(
      { error: "Database not configured or unavailable." },
      { status: 503 }
    );
  }
  return NextResponse.json({ itineraries });
}

export async function POST(req: NextRequest) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const input = sanitizeItinerary(body);
  if (!input.clientName) {
    return NextResponse.json({ error: "Client name is required." }, { status: 400 });
  }
  if (!input.sections.some((s) => (s.groups ?? []).some((g) => (g.flights ?? []).length))) {
    return NextResponse.json({ error: "Add at least one flight." }, { status: 400 });
  }
  const ok = await upsertItinerary(input);
  if (!ok) {
    return NextResponse.json(
      { error: "Database not configured or unavailable." },
      { status: 503 }
    );
  }
  return NextResponse.json({ success: true, id: input.id, token: input.token });
}
