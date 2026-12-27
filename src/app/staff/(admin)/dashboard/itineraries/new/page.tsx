import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ItineraryForm from "@/components/staff/ItineraryForm";
import { newItineraryState } from "@/lib/itinerary/form-state";

export const dynamic = "force-dynamic";

export default function NewItineraryPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/staff/dashboard/itineraries"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Itineraries
        </Link>
        <h1 className="mt-2 text-xl font-bold text-[#002a62]">New itinerary</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add the client, the flights and any connection notes. The PDF is generated from this.
        </p>
      </div>
      <ItineraryForm initial={newItineraryState()} />
    </div>
  );
}
