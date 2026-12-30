import type { FlightQuotePayload } from "@/lib/flight-quote";

export class FlightQuotePdfError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "FlightQuotePdfError";
    this.status = status;
  }
}

export type FlightQuoteShareOutcome = "shared" | "downloaded" | "cancelled";

function fallbackFileName(payload: FlightQuotePayload): string {
  const from = payload.departureCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const to = payload.arrivalCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const dates =
    payload.tripType === "round" && payload.returnDate
      ? `${payload.outboundDate}_to_${payload.returnDate}`
      : payload.outboundDate;
  return `Arc-Travel-Flight-Itinerary-${from}-${to}-${dates}.pdf`;
}

/** Ask the staff endpoint for the branded PDF and return its bytes + filename. */
export async function requestFlightQuotePdf(
  payload: FlightQuotePayload,
  signal?: AbortSignal
): Promise<{ blob: Blob; filename: string }> {
  const response = await fetch("/api/staff/flight-quote/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Could not prepare the itinerary PDF. Please try again.";
    try {
      const data = (await response.json()) as { error?: unknown };
      if (typeof data?.error === "string" && data.error.trim()) {
        message = data.error;
      }
    } catch {
      // Non-JSON error page: keep the friendly fallback above.
    }
    throw new FlightQuotePdfError(message, response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/i.exec(disposition);
  return {
    blob,
    filename: match?.[1] ?? fallbackFileName(payload),
  };
}

/** Trigger a normal browser download for the generated PDF. */
export function saveFlightQuotePdf(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Share the PDF through the device share sheet when the browser supports file
 * sharing. Otherwise save it so it can be attached to WhatsApp or an email.
 */
export async function shareOrSaveFlightQuotePdf(
  blob: Blob,
  filename: string,
  title: string
): Promise<FlightQuoteShareOutcome> {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      const file = new File([blob], filename, { type: "application/pdf" });
      const canShareFiles =
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFiles) {
        try {
          await navigator.share({
            files: [file],
            title,
            text: "Your flight itinerary and all-in fare from Arc Travel & Tours.",
          });
          return "shared";
        } catch (error) {
          if (
            error instanceof DOMException && error.name === "AbortError"
          ) {
            return "cancelled";
          }
          // A denied share (for example, because activation expired while the
          // PDF was rendering) falls back to a download below.
        }
      }
    } catch {
      // Unsupported File/canShare implementations fall through to download.
    }
  }

  saveFlightQuotePdf(blob, filename);
  return "downloaded";
}
