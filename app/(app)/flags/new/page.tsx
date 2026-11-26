import Link from "next/link";
import { FlagForm } from "@/components/FlagForm";
import { PageHeader } from "@/components/ui";
import { ChevronRightIcon } from "@/components/Icons";
import { listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "New flag" };

export default async function NewFlagPage({
  searchParams,
}: PageProps<"/flags/new">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const initialProjectId = typeof params.projectId === "string" ? params.projectId : "";
  const projects = await listProjects(userId, { limit: "50" });

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#7b8881]">
        <Link href="/flags" className="hover:text-[#0f766e]">Feature flags</Link>
        <ChevronRightIcon className="h-3 w-3" />
        <span className="text-[#35423c]">New flag</span>
      </nav>
      <PageHeader
        eyebrow="Release control"
        title="Create a flag"
        description="Define the variations and default value. Targeting and rollout can be configured next."
      />
      {projects.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#ccd6d0] bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold">Create a project first</p>
          <p className="mt-1.5 text-sm text-[#7b8881]">
            Flags belong to a project, and a project needs at least one before you can add a flag.
          </p>
          <Link href="/projects" className="mt-4 inline-block rounded-md bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b5f59]">
            Go to projects
          </Link>
        </div>
      ) : (
        <FlagForm projects={projects.items.map((project) => ({ id: project.id, name: project.name }))} initialProjectId={initialProjectId} />
      )}
    </>
  );
}
