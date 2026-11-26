import Link from "next/link";
import { notFound } from "next/navigation";
import { FlagForm } from "@/components/FlagForm";
import { PageHeader } from "@/components/ui";
import { ChevronRightIcon } from "@/components/Icons";
import { listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { getFlag } from "@/lib/queries";

export const metadata = { title: "Edit flag" };

export default async function EditFlagPage({
  params,
}: PageProps<"/flags/[id]/edit">) {
  const userId = await requireUserId();
  const { id } = await params;
  const [flag, projects] = await Promise.all([
    getFlag(userId, id),
    listProjects(userId, { limit: "50" }),
  ]);
  if (!flag) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#7b8881]">
        <Link href="/flags" className="hover:text-[#0f766e]">Feature flags</Link>
        <ChevronRightIcon className="h-3 w-3" />
        <Link href={`/flags/${flag.id}`} className="hover:text-[#0f766e]">{flag.key}</Link>
        <ChevronRightIcon className="h-3 w-3" />
        <span className="text-[#35423c]">Edit</span>
      </nav>
      <PageHeader
        eyebrow="Release control"
        title={`Edit ${flag.name}`}
        description="Changes are recorded in the audit trail."
      />
      <FlagForm
        projects={projects.items.map((project) => ({ id: project.id, name: project.name }))}
        flag={flag}
      />
    </>
  );
}
