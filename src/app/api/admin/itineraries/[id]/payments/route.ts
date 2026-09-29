import { NextRequest, NextResponse } from "next/server";
import { isStaffAuthed } from "@/lib/staff-auth";
import { adminGetItinerary } from "@/lib/stores/itineraries";
import { adminListPayments, createPayment, sanitizePayment } from "@/lib/stores/payments";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const payments = await adminListPayments(id);
  if (payments === null) {
    return NextResponse.json(
      { error: "Database not configured, or the payments table is missing (run the migration)." },
      { status: 503 }
    );
  }
  return NextResponse.json({ payments });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const itinerary = await adminGetItinerary(id);
  if (!itinerary) {
    return NextResponse.json({ error: "Itinerary not found." }, { status: 404 });
  }
  const body = await req.json().catch(() => ({}));
  const input = sanitizePayment(body, id, itinerary.currency);
  if (input.amount <= 0) {
    return NextResponse.json({ error: "Enter an amount greater than zero." }, { status: 400 });
  }
  const payment = await createPayment(input);
  if (!payment) {
    return NextResponse.json(
      { error: "Could not create the payment request." },
      { status: 503 }
    );
  }
  return NextResponse.json({ success: true, payment });
}
