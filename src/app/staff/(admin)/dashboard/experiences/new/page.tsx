import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ExperienceForm from "@/components/staff/ExperienceForm";
import { newExperienceState } from "@/lib/experiences/form-state";

export const dynamic = "force-dynamic";

export default function NewExperiencePage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/staff/dashboard/experiences"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Experiences
        </Link>
        <h1 className="mt-2 text-xl font-bold text-[#002a62]">New experience</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Describe the experience and agree the community share with the hosts.
        </p>
      </div>
      <ExperienceForm initial={newExperienceState()} />
    </div>
  );
}
