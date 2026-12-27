// Public receipt download, addressed by the itinerary token + payment id.
// Runs on the Node runtime (PDFKit).
import { NextRequest, NextResponse } from "next/server";
import { getReceiptContext } from "@/lib/stores/payments";
import { renderReceiptPdfBuffer } from "@/lib/itinerary/receipt-pdf";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string; paymentId: string }> }
) {
  const { token, paymentId } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(token) || !/^pay_[a-z0-9]{16,32}$/i.test(paymentId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ctx = await getReceiptContext(token, paymentId);
  if (!ctx) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (ctx.payment.status !== "paid") {
    return NextResponse.json(
      { error: "A receipt is available once this payment is marked as paid." },
      { status: 409 }
    );
  }

  try {
    const buffer = await renderReceiptPdfBuffer(ctx);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="receipt-${ctx.payment.reference}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    console.error("[receipt pdf] render failed:", err);
    return NextResponse.json({ error: "Could not generate the receipt." }, { status: 500 });
  }
}
