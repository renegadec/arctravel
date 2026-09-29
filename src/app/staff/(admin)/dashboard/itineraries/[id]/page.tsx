import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { adminGetItinerary } from "@/lib/stores/itineraries";
import ItineraryForm from "@/components/staff/ItineraryForm";
import { sectionsToFormState, type ItineraryFormState } from "@/lib/itinerary/form-state";
import PaymentsPanel from "@/components/staff/PaymentsPanel";
import { adminListPayments } from "@/lib/stores/payments";

export const dynamic = "force-dynamic";

export default async function EditItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const itinerary = await adminGetItinerary(id);
  if (!itinerary) notFound();
  const payments = (await adminListPayments(id)) ?? [];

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
    sections: sectionsToFormState(itinerary.sections),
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
      <PaymentsPanel
        itineraryId={itinerary.id}
        token={itinerary.token}
        currency={itinerary.currency}
        payments={payments}
      />
    </div>
  );
}
