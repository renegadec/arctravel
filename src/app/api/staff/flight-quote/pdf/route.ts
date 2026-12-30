import { NextRequest, NextResponse } from "next/server";
import { applyFlightMarkup } from "@/lib/flight-markup";
import { getFlightMarkupTiers } from "@/lib/flight-markup-settings";
import {
  flightQuoteRequestSchema,
  type FlightQuotePayload,
} from "@/lib/flight-quote";
import { renderFlightQuotePdf } from "@/lib/itinerary/flight-quote-pdf";
import { isStaffAuthed } from "@/lib/staff-auth";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

function quoteFileName(payload: FlightQuotePayload): string {
  const from = payload.departureCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const to = payload.arrivalCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const datePart =
    payload.tripType === "round" && payload.returnDate
      ? `${payload.outboundDate}_to_${payload.returnDate}`
      : payload.outboundDate;
  return `Arc-Travel-Flight-Itinerary-${from}-${to}-${datePart}.pdf`;
}

export async function POST(request: NextRequest) {
  if (!isStaffAuthed(request)) {
    return NextResponse.json(
      { error: "Your staff session has expired. Please sign in again." },
      { status: 401 }
    );
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Those flight details are too large to process." },
      { status: 413 }
    );
  }

  let input: unknown;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Those flight details are too large to process." },
        { status: 413 }
      );
    }
    input = JSON.parse(body);
  } catch {
    return NextResponse.json(
      { error: "The itinerary details could not be read." },
      { status: 400 }
    );
  }

  const parsed = flightQuoteRequestSchema.safeParse(input);
  if (!parsed.success) {
    const missingClientName = parsed.error.issues.some(
      (issue) => issue.path[0] === "preparedFor"
    );
    return NextResponse.json(
      {
        error: missingClientName
          ? "Add the client name before sharing this quote."
          : "Please re-select the flights and try again.",
      },
      { status: 400 }
    );
  }
  const payload = parsed.data;

  if (payload.tripType === "round" && !payload.return) {
    return NextResponse.json(
      { error: "Please select a return flight and try again." },
      { status: 400 }
    );
  }

  // The browser never sends a display total. Apply the saved markup bands here,
  // just as the portal does on screen, so the PDF's all-in figure is derived
  // server-side from the selected fare.
  const baseFare =
    payload.tripType === "round"
      ? payload.return?.fare
      : payload.outbound.fare;
  if (!baseFare) {
    return NextResponse.json(
      { error: "Please re-select the flights and try again." },
      { status: 400 }
    );
  }

  try {
    const tiers = await getFlightMarkupTiers();
    const finalTotal = applyFlightMarkup(baseFare, tiers).total;
    const buffer = await renderFlightQuotePdf(payload, finalTotal);
    const fileName = quoteFileName(payload);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error("[flight quote pdf] render failed:", error);
    return NextResponse.json(
      { error: "Could not generate the itinerary PDF. Please try again." },
      { status: 500 }
    );
  }
}
