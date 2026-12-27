import Link from "next/link";
import { isDbConfigured, type DbStatus } from "@/lib/db";
import { adminListItineraries } from "@/lib/stores/itineraries";
import DbSetupBanner from "@/components/staff/DbSetupBanner";
import { DeleteItineraryButton } from "@/components/staff/DeleteButtons";
import { Plus, ExternalLink, Pencil, Globe } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-500/10 text-blue-700",
  confirmed: "bg-emerald-500/10 text-emerald-700",
  travelled: "bg-[#002a62]/10 text-[#002a62]",
  cancelled: "bg-red-500/10 text-red-700",
};

export default async function ItinerariesAdminPage() {
  const itineraries = await adminListItineraries();
  const status: DbStatus =
    itineraries === null ? (isDbConfigured() ? "not-ready" : "no-db") : "ok";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#002a62]">Itineraries</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build branded itineraries and combined tickets, then share a PDF link with the client.
          </p>
        </div>
        {status === "ok" && (
          <Link
            href="/staff/dashboard/itineraries/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#ff8912] px-4 text-sm font-semibold text-white shadow-md shadow-[#ff8912]/25 transition-colors hover:bg-[#e67a00]"
          >
            <Plus className="h-4 w-4" />
            New Itinerary
          </Link>
        )}
      </div>

      {itineraries === null ? (
        <DbSetupBanner status={status} />
      ) : itineraries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">No itineraries yet.</p>
          <Link
            href="/staff/dashboard/itineraries/new"
            className="mt-3 inline-block text-sm font-semibold text-[#ff8912] underline"
          >
            Create the first one
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Flights</th>
                <th className="px-4 py-3 font-semibold">Updated</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {itineraries.map((it) => (
                <tr key={it.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{it.clientName}</div>
                    {it.clientEmail && (
                      <div className="text-xs text-muted-foreground">{it.clientEmail}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        STATUS_STYLES[it.status] ?? "bg-muted text-muted-foreground"
                      }`}
                    >
                      {it.status}
                    </span>
                    {!it.published && (
                      <span className="ml-2 text-xs text-muted-foreground">not shared</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{it.segmentCount}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(it.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {it.published && (
                        <>
                          <a
                            href={`/i/${it.token}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Open the client share page"
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <Globe className="h-4 w-4" />
                          </a>
                          <a
                            href={`/api/itineraries/${it.token}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            title="Open PDF"
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </>
                      )}
                      <Link
                        href={`/staff/dashboard/itineraries/${it.id}`}
                        title="Edit"
                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <DeleteItineraryButton id={it.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
