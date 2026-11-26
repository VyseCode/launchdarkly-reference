import { EmptyState, PageHeader, Panel, formatWhen } from "@/components/ui";
import { getAudit, listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Audit trail" };

export default async function AuditPage({
  searchParams,
}: PageProps<"/audit">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const projectId = typeof params.projectId === "string" ? params.projectId : "";
  const [entries, projects] = await Promise.all([
    getAudit(userId, { projectId, limit: "50" }),
    listProjects(userId, { limit: "50" }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Governance"
        title="Audit trail"
        description="Every flag, rule, rollout and SDK key change, with the person who made it."
      />

      <form method="get" className="mb-5 flex flex-wrap gap-2">
        <div className="min-w-52 flex-1 sm:max-w-xs">
          <select
            name="projectId"
            aria-label="Filter by project"
            defaultValue={projectId}
            className="w-full rounded-md border border-[#d5dcd7] bg-white py-2.5 pl-3 pr-3 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
          >
            <option value="">All projects</option>
            {projects.items.map((project) => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded-md border border-[#d5dcd7] bg-white px-4 text-sm font-medium hover:bg-[#f5f8f5]">
          Apply
        </button>
      </form>

      <Panel>
        {entries.length === 0 ? (
          <EmptyState
            title="No changes recorded"
            description="Flag changes will appear here as soon as your team starts making them."
          />
        ) : (
          <ul className="divide-y divide-[#eef1ee]">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start gap-3 px-5 py-4">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0f766e]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{entry.summary}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#7b8881]">
                    <span className="font-mono">{entry.action}</span>
                    <span>{entry.projectName}</span>
                    {entry.flagName && <span>{entry.flagName}</span>}
                  </p>
                </div>
                <div className="text-right text-xs text-[#7b8881]">
                  <p>{entry.actorName}</p>
                  <p className="mt-0.5">{formatWhen(entry.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
