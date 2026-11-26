import Link from "next/link";
import { Suspense } from "react";
import PageSkeleton from "@/components/PageSkeleton";
import { ProjectCreator } from "@/components/ProjectCreator";
import { EmptyState, PageHeader, Panel, Pagination, SecondaryLink } from "@/components/ui";
import { ArrowUpRightIcon, SearchIcon } from "@/components/Icons";
import { listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: PageProps<"/projects">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const page = typeof params.page === "string" ? params.page : "1";

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Each project owns its flags, environments and SDK keys."
        action={<ProjectCreator />}
      />

      <form method="get" className="mb-5 flex gap-2">
        <div className="relative flex-1 sm:max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa59f]" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search projects by name"
            aria-label="Search projects"
            className="w-full rounded-md border border-[#d5dcd7] bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
          />
        </div>
        <button
          type="submit"
          className="rounded-md border border-[#d5dcd7] bg-white px-4 text-sm font-medium hover:bg-[#f5f8f5]"
        >
          Search
        </button>
      </form>

      <Suspense fallback={<PageSkeleton />}>
        <ProjectsContent userId={userId} q={q} page={page} />
      </Suspense>
    </>
  );
}

async function ProjectsContent({
  userId,
  q,
  page,
}: {
  userId: string;
  q: string;
  page: string;
}) {
  const result = await listProjects(userId, { q, page, limit: "10" });
  const hrefFor = (target: number) =>
    `/projects?page=${target}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
      <Panel>
        {result.items.length === 0 ? (
          <EmptyState
            title={q ? "No projects match that search" : "No projects yet"}
            description={
              q
                ? "Try a different name or clear the search to see all projects."
                : "Create a project to start grouping feature flags and SDK keys."
            }
            action={
              q ? (
                <SecondaryLink href="/projects">Clear search</SecondaryLink>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 border-b border-[#eef1ee] px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-[#9aa59f] md:grid">
              <span>Project</span>
              <span>Key</span>
              <span>Flags</span>
              <span>Environments</span>
              <span className="w-5" />
            </div>
            <div className="divide-y divide-[#eef1ee]">
              {result.items.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="grid gap-2 px-5 py-4 transition hover:bg-[#fafbfa] md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-center md:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{project.name}</p>
                    <p className="mt-0.5 truncate text-xs text-[#7b8881]">
                      {project.description || "No description"}
                    </p>
                  </div>
                  <code className="font-mono text-xs text-[#58655e]">{project.key}</code>
                  <span className="text-sm tabular-nums">{project.flagCount}</span>
                  <span className="text-sm tabular-nums">{project.environmentCount}</span>
                  <ArrowUpRightIcon className="hidden h-4 w-4 text-[#9aa59f] md:block" />
                </Link>
              ))}
            </div>
          </>
        )}
        <Pagination page={result.page} pages={result.pages} hrefFor={hrefFor} />
      </Panel>
  );
}
