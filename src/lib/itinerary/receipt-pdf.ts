// Branded payment receipt (single page).
//
// Deliberately separate from the itinerary renderer: a receipt is a financial
// document with its own layout and much less content.
import PDFDocument from "pdfkit";
import path from "node:path";
import type { ReceiptContext } from "@/lib/stores/payments";

const NAVY = "#002a62";
const ORANGE = "#ff8912";
const GRAY = "#6b7280";
const DARK = "#1f2937";
const LIGHT = "#f5f7fa";
const R = "Poppins";
const B = "Poppins-Bold";
const BRAND = "Arc Travel & Tours";

const brandAsset = (...parts: string[]) => path.join(process.cwd(), "public", "brand", ...parts);

function money(amount: number, currency: string): string {
  return `${currency} ${amount.toFixed(2)}`;
}

function formatPaidDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Local, human format — receipts are read, not parsed.
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function renderReceiptPdfBuffer(ctx: ReceiptContext): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 40, left: 50, right: 50, bottom: 0 },
        info: {
          Title: `Receipt ${ctx.payment.reference}`,
          Author: BRAND,
          Subject: "Payment receipt",
        },
      });
      doc.registerFont(R, brandAsset("fonts", "Poppins-Regular.ttf"));
      doc.registerFont(B, brandAsset("fonts", "Poppins-Bold.ttf"));

      const W = doc.page.width - 100;
      const { payment } = ctx;

      // header
      doc.image(brandAsset("logo.png"), 50, 28, { width: 60 });
      doc.fillColor(NAVY).font(B).fontSize(19).text(BRAND, 122, 36, { width: 300 });
      doc.fillColor(ORANGE).font(R).fontSize(11).text("Payment Receipt", 122, 64, { width: 300 });
      doc
        .fillColor(GRAY)
        .font(R)
        .fontSize(10)
        .text(`Receipt ${payment.reference}`, 350, 40, { width: 195, align: "right" })
        .text(formatPaidDate(payment.paidAt) || formatPaidDate(payment.requestedAt), 350, 56, {
          width: 195,
          align: "right",
        });

      let y = 130;

      // received-for block
      doc.fillColor(GRAY).font(R).fontSize(8).text("RECEIVED FROM", 50, y, { width: W });
      doc.fillColor(DARK).font(R).fontSize(12).text(ctx.clientName, 50, y + 14, { width: W });
      if (ctx.clientEmail) {
        doc.fillColor(GRAY).font(R).fontSize(9).text(ctx.clientEmail, 50, y + 32, { width: W });
        y += 12;
      }
      y += 56;

      doc.fillColor(GRAY).font(R).fontSize(8).text("FOR", 50, y, { width: W });
      doc
        .fillColor(DARK)
        .font(R)
        .fontSize(12)
        .text(`${ctx.itineraryTitle} — reference ${ctx.itineraryRef}`, 50, y + 14, { width: W });
      y += 56;

      // amount panel
      const panelH = 86;
      doc.rect(50, y, W, panelH).fill(LIGHT);
      doc.rect(50, y, 5, panelH).fill(ORANGE);
      doc
        .fillColor(GRAY)
        .font(R)
        .fontSize(9)
        .text("AMOUNT RECEIVED", 70, y + 16, { width: 200 });
      doc
        .fillColor(NAVY)
        .font(B)
        .fontSize(26)
        .text(money(payment.amount, payment.currency), 70, y + 32, { width: 300 });
      doc
        .fillColor(GRAY)
        .font(R)
        .fontSize(9)
        .text(
          `${payment.label || payment.kind} · ${(payment.method || "other").replace("_", " ")}`,
          360,
          y + 38,
          { width: 185, align: "right" }
        );
      y += panelH + 28;

      // balance
      doc.fillColor(GRAY).font(R).fontSize(8).text("BALANCE", 50, y, { width: W });
      const rows: [string, string][] = [
        ["Received with this payment", money(payment.amount, payment.currency)],
        ["Received previously", money(ctx.otherPaid, payment.currency)],
        ["Still outstanding", money(ctx.otherOutstanding, payment.currency)],
      ];
      y += 16;
      rows.forEach(([label, value], i) => {
        const strong = i === rows.length - 1;
        doc
          .fillColor(strong ? NAVY : DARK)
          .font(strong ? B : R)
          .fontSize(11)
          .text(label, 50, y, { width: W - 160 })
          .text(value, 300, y, { width: W - 250, align: "right" });
        y += 22;
      });

      y += 10;
      doc
        .fillColor(GRAY)
        .font(R)
        .fontSize(8.5)
        .text(
          "This receipt confirms the amount received against the itinerary above. " +
            "Please quote the receipt reference in any correspondence.",
          50,
          y,
          { width: W }
        );

      // footer
      const footerY = doc.page.height - 62;
      doc.rect(0, footerY, doc.page.width, 62).fill(NAVY);
      doc.fillColor("white").font(B).fontSize(10).text(BRAND, 50, footerY + 8, { width: W });
      doc
        .fillColor("white")
        .font(R)
        .fontSize(8.5)
        .text("bookings@arctravel.co.zw  ·  +263 78 657 7594  ·  www.arctravel.co.zw", 50, footerY + 24, {
          width: W,
        });

      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.end();
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}
