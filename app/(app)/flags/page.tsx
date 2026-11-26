import Link from "next/link";
import { Suspense } from "react";
import PageSkeleton from "@/components/PageSkeleton";
import { ToggleButton } from "@/components/ToggleButton";
import {
  EmptyState,
  PageHeader,
  Panel,
  Pagination,
  PrimaryLink,
  SecondaryLink,
  StatusBadge,
  TypeBadge,
  formatWhen,
} from "@/components/ui";
import { PlusIcon, SearchIcon } from "@/components/Icons";
import { listFlags, listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Feature flags" };

const str = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : "";

export default async function FlagsPage({
  searchParams,
}: PageProps<"/flags">) {
  const userId = await requireUserId();
  const params = await searchParams;
  const q = str(params.q);
  const status = str(params.status);
  const type = str(params.type);
  const projectId = str(params.projectId);
  const sort = str(params.sort) || "updatedAt";
  const order = str(params.order) || "desc";
  const page = str(params.page) || "1";

  const projects = await listProjects(userId, { limit: "50" });

  return (
    <>
      <PageHeader
        eyebrow="Release control"
        title="Feature flags"
        description="Search, filter and control every flag your team can see."
        action={
          <PrimaryLink href="/flags/new">
            <PlusIcon className="h-4 w-4" /> New flag
          </PrimaryLink>
        }
      />

      <form method="get" className="mb-5 grid gap-2 rounded-xl border border-[#e2e6e2] bg-white p-4 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa59f]" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name, key or description"
            aria-label="Search flags"
            className="w-full rounded-md border border-[#d5dcd7] py-2 pl-9 pr-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
          />
        </div>
        <select name="status" aria-label="Status" defaultValue={status} className="rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]">
          <option value="">All statuses</option>
          <option value="on">On</option>
          <option value="off">Off</option>
          <option value="archived">Archived</option>
        </select>
        <select name="type" aria-label="Type" defaultValue={type} className="rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]">
          <option value="">All types</option>
          <option value="boolean">boolean</option>
          <option value="string">string</option>
          <option value="number">number</option>
          <option value="json">json</option>
        </select>
        <select name="projectId" aria-label="Project" defaultValue={projectId} className="rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]">
          <option value="">All projects</option>
          {projects.items.map((project) => (
            <option key={project.id} value={project.id}>{project.name}</option>
          ))}
        </select>
        <select name="sort" aria-label="Sort by" defaultValue={sort} className="rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]">
          <option value="updatedAt">Last updated</option>
          <option value="createdAt">Created</option>
          <option value="name">Name</option>
          <option value="key">Key</option>
        </select>
        <button type="submit" className="rounded-md bg-[#0f766e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b5f59]">
          Apply
        </button>
      </form>

      <Suspense fallback={<PageSkeleton />}>
        <FlagsContent
          userId={userId}
          filters={{ q, status, type, projectId, sort, order, page }}
        />
      </Suspense>
    </>
  );
}

type Filters = {
  q: string;
  status: string;
  type: string;
  projectId: string;
  sort: string;
  order: string;
  page: string;
};

async function FlagsContent({
  userId,
  filters,
}: {
  userId: string;
  filters: Filters;
}) {
  const { q, status, type, projectId, sort, order, page } = filters;
  const result = await listFlags(userId, {
    q, status, type, projectId, sort, order, page, limit: "10",
  });
  const queryFor = (changes: Record<string, string>) => {
    const next = new URLSearchParams();
    const values = { q, status, type, projectId, sort, order, ...changes };
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
    }
    const query = next.toString();
    return query ? `?${query}` : "";
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[#7b8881]">
        <span><strong className="text-[#35423c]">{result.total}</strong> flags</span>
        {order === "asc" ? (
          <Link href={`/flags${queryFor({ order: "desc" })}`} className="rounded border border-[#d5dcd7] px-2 py-1 hover:bg-[#f5f8f5]">
            Ascending · switch
          </Link>
        ) : (
          <Link href={`/flags${queryFor({ order: "asc" })}`} className="rounded border border-[#d5dcd7] px-2 py-1 hover:bg-[#f5f8f5]">
            Descending · switch
          </Link>
        )}
      </div>

      <Panel>
        {result.items.length === 0 ? (
          <EmptyState
            title="No flags found"
            description="Nothing matches those filters. Adjust the search or create a new flag."
            action={<SecondaryLink href="/flags">Clear filters</SecondaryLink>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#eef1ee] font-mono text-[10px] uppercase tracking-widest text-[#9aa59f]">
                  <th className="px-5 py-3 font-medium">Flag</th>
                  <th className="px-3 py-3 font-medium">Project</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Evaluations</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                  <th className="px-5 py-3 text-right font-medium">On / Off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1ee]">
                {result.items.map((flag) => (
                  <tr key={flag.id} className="hover:bg-[#fafbfa]">
                    <td className="px-5 py-3.5">
                      <Link href={`/flags/${flag.id}`} className="font-semibold hover:text-[#0f766e]">
                        {flag.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-[#7b8881]">{flag.key}</p>
                    </td>
                    <td className="px-3 py-3.5 text-xs text-[#58655e]">{flag.projectName || "—"}</td>
                    <td className="px-3 py-3.5"><TypeBadge type={flag.type} /></td>
                    <td className="px-3 py-3.5"><StatusBadge status={flag.status} /></td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-[#35423c]">{flag.evaluations.toLocaleString()}</td>
                    <td className="px-3 py-3.5 text-xs text-[#7b8881]">{formatWhen(flag.updatedAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end">
                        <ToggleButton flagId={flag.id} on={flag.on} disabled={flag.archived} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={result.page}
          pages={result.pages}
          hrefFor={(target) => `/flags${queryFor({ page: String(target) })}`}
        />
      </Panel>
    </>
  );
}
