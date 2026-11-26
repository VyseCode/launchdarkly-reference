import { notFound } from "next/navigation";
import Link from "next/link";
import { Types } from "mongoose";
import { EnvironmentManager } from "@/components/EnvironmentManager";
import { ToggleButton } from "@/components/ToggleButton";
import {
  EmptyState,
  PageHeader,
  Panel,
  PanelHeading,
  SecondaryLink,
  StatusBadge,
  TypeBadge,
  formatWhen,
} from "@/components/ui";
import { ChevronRightIcon, PlusIcon } from "@/components/Icons";
import { connectDB } from "@/lib/db";
import { hasProjectAccess } from "@/lib/access";
import { requireUserId } from "@/lib/session";
import { getEnvironments, listFlags } from "@/lib/queries";
import { Project } from "@/models/Project";

export const metadata = { title: "Project" };

export default async function ProjectDetailPage({
  params,
}: PageProps<"/projects/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  if (!Types.ObjectId.isValid(id) || !(await hasProjectAccess(userId, id))) notFound();

  await connectDB();
  const project = await Project.findById(id).select("name key description createdAt").lean();
  if (!project) notFound();

  const [environments, flags] = await Promise.all([
    getEnvironments(userId, id),
    listFlags(userId, { projectId: id, limit: "50" }),
  ]);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#7b8881]">
        <Link href="/projects" className="hover:text-[#0f766e]">Projects</Link>
        <ChevronRightIcon className="h-3 w-3" />
        <span className="text-[#35423c]">{project.name}</span>
      </nav>

      <PageHeader
        eyebrow="Project"
        title={project.name}
        description={project.description || "No description for this project yet."}
        action={
          <SecondaryLink href="/flags/new">
            <PlusIcon className="h-4 w-4" /> New flag
          </SecondaryLink>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <span className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#58655e]">
          {project.key}
        </span>
        <span className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 text-xs text-[#58655e]">
          {flags.items.length} flags
        </span>
        <span className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 text-xs text-[#58655e]">
          {environments.length} environments
        </span>
        <span className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 text-xs text-[#58655e]">
          Created {formatWhen(project.createdAt.toISOString())}
        </span>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel>
          <PanelHeading
            title="Flags in this project"
            hint="Toggle a flag to instantly change its on/off state."
            action={
              <Link href={`/flags?projectId=${id}`} className="text-xs font-semibold text-[#0f766e] hover:underline">
                View all
              </Link>
            }
          />
          {flags.items.length === 0 ? (
            <EmptyState
              title="No flags in this project"
              description="Create your first flag to begin controlling rollouts and targeting."
              action={<SecondaryLink href={`/flags/new?projectId=${id}`}><PlusIcon className="h-4 w-4" /> New flag</SecondaryLink>}
            />
          ) : (
            <div className="divide-y divide-[#eef1ee]">
              {flags.items.map((flag) => (
                <div key={flag.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <Link href={`/flags/${flag.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold hover:text-[#0f766e]">{flag.name}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-[#7b8881]">{flag.key}</p>
                  </Link>
                  <TypeBadge type={flag.type} />
                  <StatusBadge status={flag.status} />
                  <ToggleButton flagId={flag.id} on={flag.on} disabled={flag.archived} />
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeading
            title="Environments & SDK keys"
            hint="Keys are local secrets used by the evaluator."
          />
          <EnvironmentManager projectId={id} environments={environments} />
        </Panel>
      </div>
    </>
  );
}
