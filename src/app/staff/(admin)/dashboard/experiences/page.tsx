import Link from "next/link";
import { isDbConfigured, type DbStatus } from "@/lib/db";
import { adminListExperiences } from "@/lib/stores/experiences";
import DbSetupBanner from "@/components/staff/DbSetupBanner";
import { DeleteExperienceButton } from "@/components/staff/DeleteButtons";
import { Plus, Pencil, BadgeCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ExperiencesAdminPage() {
  const experiences = await adminListExperiences();
  const status: DbStatus =
    experiences === null ? (isDbConfigured() ? "not-ready" : "no-db") : "ok";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#002a62]">Experiences</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Community tourism listings — village stays, workshops and guided walks.
          </p>
        </div>
        {status === "ok" && (
          <Link
            href="/staff/dashboard/experiences/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#ff8912] px-4 text-sm font-semibold text-white shadow-md shadow-[#ff8912]/25 transition-colors hover:bg-[#e67a00]"
          >
            <Plus className="h-4 w-4" />
            Add Experience
          </Link>
        )}
      </div>

      {experiences === null ? (
        <DbSetupBanner status={status} />
      ) : experiences.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">No experiences yet.</p>
          <Link
            href="/staff/dashboard/experiences/new"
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
                <th className="px-4 py-3 font-semibold">Experience</th>
                <th className="px-4 py-3 font-semibold">Region</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Share</th>
                <th className="px-4 py-3 font-semibold">State</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {experiences.map((exp) => (
                <tr key={exp.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      {exp.title}
                      {exp.verified && <BadgeCheck className="h-4 w-4 text-[#ff8912]" />}
                    </div>
                    <div className="text-xs text-muted-foreground">{exp.category}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{exp.region || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {exp.currency} {exp.pricePerPerson.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{exp.communityShare}%</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        exp.published
                          ? "bg-emerald-500/10 text-emerald-700"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {exp.published ? "published" : "hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/staff/dashboard/experiences/${exp.id}`}
                        title="Edit"
                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <DeleteExperienceButton id={exp.id} />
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
