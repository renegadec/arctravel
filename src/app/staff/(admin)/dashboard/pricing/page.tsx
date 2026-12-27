import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getDbStatus } from "@/lib/db";
import { getFlightMarkupTiers } from "@/lib/flight-markup-settings";
import FlightMarkupForm from "@/components/staff/FlightMarkupForm";
import DbSetupBanner from "@/components/staff/DbSetupBanner";

export const dynamic = "force-dynamic";

export default async function FlightPricingSettingsPage() {
  const [tiers, status] = await Promise.all([
    getFlightMarkupTiers(),
    getDbStatus(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/staff/dashboard"
          className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-[#002a62]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>
        <h1 className="text-xl font-bold text-[#002a62]">Flight pricing</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Set the markup added to live airline fares in the flight pricing
          portal. Clients see only the final price — the bands and markup
          breakdown stay here.
        </p>
      </div>

      {status !== "ok" && <DbSetupBanner status={status} />}

      <FlightMarkupForm initialTiers={tiers} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-muted-foreground shadow-sm">
        <h2 className="text-sm font-semibold text-[#002a62]">
          How the bands work
        </h2>
        <p className="mt-2">
          Bands are based on the airline fare before markup. The portal adds
          the matching percentage to calculate the final price shown to the
          client. The top band is always open-ended, so every fare has a rate.
        </p>
        <p className="mt-2">
          Saved changes apply the next time the flight pricing portal is
          loaded. If no rules are saved yet, the portal uses the default bands
          shown above.
        </p>
      </div>
    </div>
  );
}
