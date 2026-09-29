import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { adminGetItinerary } from "@/lib/stores/itineraries";
import ItineraryForm from "@/components/staff/ItineraryForm";
import { emptyGroup, type ItineraryFormState } from "@/lib/itinerary/form-state";

export const dynamic = "force-dynamic";

export default async function EditItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const itinerary = await adminGetItinerary(id);
  if (!itinerary) notFound();

  const initial: ItineraryFormState = {
    id: itinerary.id,
    token: itinerary.token,
    clientName: itinerary.clientName,
    clientEmail: itinerary.clientEmail,
    clientPhone: itinerary.clientPhone,
    title: itinerary.title,
    subtitle: itinerary.subtitle,
    status: itinerary.status,
    closingNote: itinerary.closingNote,
    published: itinerary.published,
    sections: itinerary.sections.map((s, si) => ({
      label: s.label ?? `Section ${si + 1}`,
      title: s.title ?? "",
      info: s.info ?? [],
      groups:
        s.groups && s.groups.length
          ? s.groups.map((g) => ({
              heading: g.heading ?? "",
              note: g.note ?? "",
              flights: (g.flights ?? []).map((f) => ({
                airline: f.airline,
                flight: f.flight,
                cabin: f.cabin ?? "Economy",
                fromCity: f.from.city,
                fromCode: f.from.code,
                fromAirport: f.from.airport,
                toCity: f.to.city,
                toCode: f.to.code,
                toAirport: f.to.airport,
                date: f.date,
                dep: f.dep,
                arr: f.arr,
                checkIn: f.checkIn ?? "",
                checkInNote: f.checkInNote ?? "",
              })),
            }))
          : [emptyGroup()],
    })),
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/staff/dashboard/itineraries"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Itineraries
        </Link>
        <h1 className="mt-2 text-xl font-bold text-[#002a62]">{itinerary.clientName}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {itinerary.title} · {itinerary.published ? "shared by link" : "not shared"}
        </p>
      </div>
      <ItineraryForm initial={initial} />
    </div>
  );
}
