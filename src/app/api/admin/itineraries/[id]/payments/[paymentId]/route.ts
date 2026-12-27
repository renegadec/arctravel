import { NextRequest, NextResponse } from "next/server";
import { isStaffAuthed } from "@/lib/staff-auth";
import { PAYMENT_STATUSES, deletePayment, updatePaymentStatus } from "@/lib/stores/payments";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { paymentId } = await params;
  const body = await req.json().catch(() => ({}));
  const status = typeof body.status === "string" ? body.status : "";
  if (!(PAYMENT_STATUSES as readonly string[]).includes(status)) {
    return NextResponse.json(
      { error: `Status must be one of: ${PAYMENT_STATUSES.join(", ")}.` },
      { status: 400 }
    );
  }
  const payment = await updatePaymentStatus(paymentId, status as (typeof PAYMENT_STATUSES)[number]);
  if (!payment) {
    return NextResponse.json({ error: "Could not update the payment." }, { status: 503 });
  }
  return NextResponse.json({ success: true, payment });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; paymentId: string }> }
) {
  if (!isStaffAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { paymentId } = await params;
  const ok = await deletePayment(paymentId);
  if (!ok) {
    return NextResponse.json({ error: "Could not delete the payment." }, { status: 503 });
  }
  return NextResponse.json({ success: true });
}
