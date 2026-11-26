import Link from "next/link";
import {
  EmptyState,
  MetricCard,
  PageHeader,
  Panel,
  PanelHeading,
  PrimaryLink,
  formatWhen,
} from "@/components/ui";
import {
  ArrowUpRightIcon,
  ChartIcon,
  HistoryIcon,
  PlusIcon,
  TerminalIcon,
} from "@/components/Icons";
import { getDashboardStats } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const userId = await requireUserId();
  const data = await getDashboardStats(userId);
  const hasData = data.totals.flags > 0;

  return (
    <>
      <PageHeader
        eyebrow="Workspace overview"
        title="Overview"
        description="A snapshot of flags, rollouts and the decisions behind them."
        action={
          <PrimaryLink href="/flags/new">
            <PlusIcon className="h-4 w-4" /> New flag
          </PrimaryLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Projects" value={data.totals.projects} hint="In your workspace" />
        <MetricCard label="Feature flags" value={data.totals.flags} hint={`${data.totals.activeFlags} active`} />
        <MetricCard label="Evaluations" value={data.totals.evaluations.toLocaleString()} hint="Recorded by local adapter" />
        <MetricCard label="Archived" value={data.totals.archivedFlags} hint={`${data.totals.changes} logged changes`} />
      </div>

      {!hasData ? (
        <Panel className="mt-5">
          <EmptyState
            title="Your workspace is ready"
            description="Create a project, add a flag, then use the evaluator to see targeting and rollouts in action."
            action={<PrimaryLink href="/projects">Create a project</PrimaryLink>}
          />
        </Panel>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <Panel>
              <PanelHeading
                title="Most evaluated flags"
                hint="Lifetime evaluations across all environments"
                action={<Link href="/flags" className="text-xs font-semibold text-[#0f766e] hover:underline">All flags</Link>}
              />
              {data.topFlags.length === 0 ? (
                <p className="px-5 py-6 text-sm text-[#7b8881]">No evaluations recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[#eef1ee]">
                  {data.topFlags.map((flag) => (
                    <li key={flag.id}>
                      <Link href={`/flags/${flag.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#fafbfa]">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#e5f0ec] text-[#0b5f59]">
                          <ChartIcon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{flag.name}</span>
                          <span className="block truncate font-mono text-xs text-[#7b8881]">{flag.key}</span>
                        </span>
                        <span className="text-sm font-semibold tabular-nums">{flag.evaluations.toLocaleString()}</span>
                        <ArrowUpRightIcon className="h-4 w-4 text-[#9aa59f]" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel>
              <PanelHeading
                title="Recent changes"
                hint="Who changed what, and when"
                action={<Link href="/audit" className="text-xs font-semibold text-[#0f766e] hover:underline">Full trail</Link>}
              />
              {data.recentChanges.length === 0 ? (
                <p className="px-5 py-6 text-sm text-[#7b8881]">No changes recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[#eef1ee]">
                  {data.recentChanges.map((change) => (
                    <li key={change.id} className="flex flex-wrap items-start gap-3 px-5 py-3.5">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0f766e]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm">{change.summary}</span>
                        <span className="mt-0.5 block font-mono text-[10px] text-[#9aa59f]">
                          {change.action} · {change.actorName}
                        </span>
                      </span>
                      <span className="text-xs text-[#7b8881]">{formatWhen(change.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel>
              <PanelHeading title="Flags by type" hint="Distribution across your workspace" />
              <div className="space-y-3 px-5 py-4">
                {(["boolean", "string", "number", "json"] as const).map((type) => {
                  const count = data.byType.find((row) => row.type === type)?.count ?? 0;
                  const share = data.totals.flags ? (count / data.totals.flags) * 100 : 0;
                  return (
                    <div key={type}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-mono text-[#58655e]">{type}</span>
                        <span className="tabular-nums text-[#7b8881]">{count}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#eef1ee]">
                        <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel>
              <PanelHeading
                title="Latest evaluations"
                hint="Most recent user contexts seen by the adapter"
                action={<Link href="/playground" className="text-xs font-semibold text-[#0f766e] hover:underline">Open evaluator</Link>}
              />
              {data.recentEvaluations.length === 0 ? (
                <p className="px-5 py-6 text-sm text-[#7b8881]">No evaluations yet.</p>
              ) : (
                <ul className="divide-y divide-[#eef1ee] px-5">
                  {data.recentEvaluations.slice(0, 5).map((event, index) => (
                    <li key={`${event.at}-${index}`} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                      <span className="flex items-center gap-2 font-mono text-[#58655e]">
                        <TerminalIcon className="h-3.5 w-3.5 text-[#9aa59f]" />
                        {event.userKey}
                      </span>
                      <span className="font-mono text-[10px] text-[#7b8881]">{event.reason}</span>
                      <span className="text-[#9aa59f]">{formatWhen(event.at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel>
              <PanelHeading title="Quick actions" hint="Common next steps" />
              <div className="space-y-2 px-5 py-4">
                <Link href="/projects" className="flex items-center justify-between rounded-md border border-[#e8ece8] px-3 py-2.5 text-sm hover:bg-[#f7f9f7]">
                  Browse projects <ArrowUpRightIcon className="h-4 w-4 text-[#9aa59f]" />
                </Link>
                <Link href="/flags" className="flex items-center justify-between rounded-md border border-[#e8ece8] px-3 py-2.5 text-sm hover:bg-[#f7f9f7]">
                  Manage flags <ArrowUpRightIcon className="h-4 w-4 text-[#9aa59f]" />
                </Link>
                <Link href="/playground" className="flex items-center justify-between rounded-md border border-[#e8ece8] px-3 py-2.5 text-sm hover:bg-[#f7f9f7]">
                  Test an evaluation <ArrowUpRightIcon className="h-4 w-4 text-[#9aa59f]" />
                </Link>
                <Link href="/audit" className="flex items-center justify-between rounded-md border border-[#e8ece8] px-3 py-2.5 text-sm hover:bg-[#f7f9f7]">
                  <span className="flex items-center gap-2"><HistoryIcon className="h-4 w-4 text-[#9aa59f]" /> Review the audit trail</span>
                  <ArrowUpRightIcon className="h-4 w-4 text-[#9aa59f]" />
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
