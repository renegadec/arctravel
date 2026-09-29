// Public, shareable itinerary page — the link staff send a client.
//
// Read-only, addressed by the itinerary's unguessable token, and only for
// published itineraries. Print-friendly so "Print → Save as PDF" matches the
// generated document.
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPublishedItinerarySpec } from "@/lib/stores/itineraries";
import type { ItineraryFlight, ItineraryGroup, ItinerarySection } from "@/lib/itinerary/pdf";
import { publicListPaymentsByToken } from "@/lib/stores/payments";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Travel Itinerary",
  robots: { index: false, follow: false },
};

const NAVY = "#002a62";
const ORANGE = "#ff8912";

function FlightCard({ flight }: { flight: ItineraryFlight }) {
  const checkText = flight.checkIn
    ? `Arrive at the airport by ${flight.checkIn}${flight.checkInNote ? ` — ${flight.checkInNote}` : ""}`
    : null;

  return (
    <div className="mt-3 rounded-lg border-l-4 border-[#ff8912] bg-[#f5f7fa] px-4 py-3">
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[9rem_1fr_auto]">
        <div>
          <p className="text-sm font-semibold text-[#002a62]">
            {flight.airline} {flight.flight}
          </p>
          {flight.cabin && <p className="text-xs text-slate-500">{flight.cabin}</p>}
        </div>
        <div>
          <p className="text-sm text-slate-800">
            {flight.from.city} ({flight.from.code}) to {flight.to.city} ({flight.to.code})
          </p>
          <p className="text-xs text-slate-500">
            {flight.from.airport} to {flight.to.airport}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-sm text-slate-800">{flight.date}</p>
          <p className="text-sm font-semibold text-[#002a62]">
            {flight.dep} to {flight.arr}
          </p>
        </div>
      </div>
      {checkText && (
        <p className="mt-2 text-xs font-semibold text-[#ff8912]">{checkText}</p>
      )}
    </div>
  );
}

function Group({ group }: { group: ItineraryGroup }) {
  return (
    <div className="mt-4">
      {group.heading && (
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {group.heading}
        </p>
      )}
      {(group.flights ?? []).map((f, i) => (
        <FlightCard key={i} flight={f} />
      ))}
      {group.note && (
        <p className="mt-2 text-xs leading-relaxed text-[#002a62]">{group.note}</p>
      )}
    </div>
  );
}

function Section({ section }: { section: ItinerarySection }) {
  return (
    <section className="mt-8">
      {section.label && (
        <p className="text-xs font-semibold uppercase tracking-widest text-[#ff8912]">
          {section.label}
        </p>
      )}
      <h2 className="mt-1 text-lg text-[#002a62]">{section.title}</h2>
      {section.info && section.info.length > 0 && (
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {section.info.map((f, i) => (
            <div key={i}>
              <dt className="text-[11px] uppercase tracking-wide text-slate-500">{f.label}</dt>
              <dd className="text-sm text-slate-800">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {(section.groups ?? []).map((g, i) => (
        <Group key={i} group={g} />
      ))}
    </section>
  );
}

export default async function PublicItineraryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(token)) notFound();

  const spec = await getPublishedItinerarySpec(token);
  if (!spec) notFound();
  const payments = await publicListPaymentsByToken(token).catch(() => []);

  return (
    <main className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <article className="mx-auto max-w-3xl bg-white px-8 py-10 shadow-sm print:max-w-none print:px-0 print:shadow-none">
        {/* header */}
        <header className="flex items-center gap-4">
          <Image src="/brand/logo.png" alt="Arc Travel & Tours" width={64} height={64} />
          <div>
            <h1 className="text-xl font-bold text-[#002a62]">Arc Travel &amp; Tours</h1>
            <p className="text-sm text-[#ff8912]">
              {spec.subtitle ?? "Combined Electronic Ticket & Itinerary"}
            </p>
          </div>
        </header>

        {/* passenger */}
        {spec.passenger && (
          <div className="mt-8">
            <h2 className="text-base text-[#002a62]">Passenger</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-slate-500">Passenger</dt>
                <dd className="text-sm text-slate-800">{spec.passenger.name}</dd>
              </div>
              {spec.passenger.email && (
                <div>
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500">Email</dt>
                  <dd className="text-sm text-slate-800">{spec.passenger.email}</dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {spec.sections.map((s, i) => (
          <Section key={i} section={s} />
        ))}

        {payments.length > 0 && (
          <section className="mt-8">
            <h2 className="text-base text-[#002a62]">Payments</h2>
            <ul className="mt-3 space-y-3">
              {payments.map((p) => (
                <li
                  key={p.id}
                  className="rounded-lg border border-slate-200 px-4 py-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm text-slate-800">
                      {p.label || p.kind} · {p.currency} {p.amount.toFixed(2)}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.status === "paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status === "paid" ? "Paid — thank you" : "Outstanding"}
                    </span>
                  </div>
                  {p.status !== "paid" && (
                    <p className="mt-2 text-sm text-slate-700">
                      Quote reference{" "}
                      <span className="font-mono font-semibold text-[#002a62]">{p.reference}</span>
                      {p.method ? ` · ${p.method.replace("_", " ")}` : ""}
                      {p.dueDate ? ` · due ${p.dueDate}` : ""}
                    </p>
                  )}
                  {p.status !== "paid" && p.note && (
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                      {p.note}
                    </p>
                  )}
                  {p.status === "paid" && (
                    <a
                      href={`/api/itineraries/${token}/receipts/${p.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-[#ff8912] underline"
                    >
                      Download receipt
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {spec.closingNote && (
          <p className="mt-8 border-t border-slate-200 pt-4 text-xs leading-relaxed text-[#002a62]">
            {spec.closingNote}
          </p>
        )}

        <footer className="mt-8 -mx-8 -mb-10 bg-[#002a62] px-8 py-5 print:mx-0">
          <p className="text-sm font-semibold text-white">Arc Travel &amp; Tours</p>
          <p className="text-xs text-white/90">
            bookings@arctravel.co.zw · +263 78 657 7594 · www.arctravel.co.zw
          </p>
        </footer>
      </article>

      <div className="mx-auto mt-6 flex max-w-3xl items-center justify-center gap-4 print:hidden">
        <a
          href={`/api/itineraries/${token}/pdf`}
          className="rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md"
          style={{ backgroundColor: ORANGE }}
        >
          Download PDF
        </a>
        <span className="text-xs text-slate-500">
          Keep this link — it always shows your latest itinerary.
        </span>
      </div>

      <p className="mt-4 text-center text-xs text-slate-400 print:hidden" style={{ color: NAVY }}>
        Arc Travel &amp; Tours
      </p>
    </main>
  );
}
