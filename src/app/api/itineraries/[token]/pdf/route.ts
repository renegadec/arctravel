// Public itinerary PDF, addressed by unguessable token.
// Runs on the Node runtime — PDFKit needs Node APIs (fonts, buffers).
import { NextRequest, NextResponse } from "next/server";
import { getPublishedItinerarySpec } from "@/lib/stores/itineraries";
import { renderItineraryPdfBuffer } from "@/lib/itinerary/pdf";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const spec = await getPublishedItinerarySpec(token);
  if (!spec) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  try {
    const buffer = await renderItineraryPdfBuffer(spec);
    const surname = spec.passenger?.name?.split(" ").slice(-1)[0] ?? "itinerary";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="itinerary-${surname.replace(/[^a-z0-9]/gi, "")}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    console.error("[itinerary pdf] render failed:", err);
    return NextResponse.json({ error: "Could not generate the PDF." }, { status: 500 });
  }
}
