import Link from "next/link";
import { notFound } from "next/navigation";
import { ToggleButton } from "@/components/ToggleButton";
import { RuleEditor } from "@/components/RuleEditor";
import { RolloutEditor } from "@/components/RolloutEditor";
import { StatsPanel } from "@/components/StatsPanel";
import {
  PageHeader,
  Panel,
  PanelHeading,
  SecondaryLink,
  StatusBadge,
  TypeBadge,
  formatWhen,
} from "@/components/ui";
import { ChevronRightIcon } from "@/components/Icons";
import { getFlag } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Flag" };

export default async function FlagDetailPage({
  params,
}: PageProps<"/flags/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const flag = await getFlag(userId, id);
  if (!flag) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#7b8881]">
        <Link href="/flags" className="hover:text-[#0f766e]">Feature flags</Link>
        <ChevronRightIcon className="h-3 w-3" />
        <span className="text-[#35423c]">{flag.key}</span>
      </nav>

      <PageHeader
        eyebrow={`${flag.projectName || "Project"} · ${flag.type}`}
        title={flag.name}
        description={flag.description || "No description for this flag yet."}
        action={
          <div className="flex items-center gap-2">
            <SecondaryLink href={`/flags/${flag.id}/edit`}>Edit settings</SecondaryLink>
            <ToggleButton flagId={flag.id} on={flag.on} disabled={flag.archived} />
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <code className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 font-mono text-xs text-[#58655e]">{flag.key}</code>
        <TypeBadge type={flag.type} />
        <StatusBadge status={flag.status} />
        <span className="rounded-md border border-[#dfe4e0] bg-white px-2.5 py-1.5 text-xs text-[#58655e]">
          Updated {formatWhen(flag.updatedAt)}
        </span>
      </div>

      <Panel>
        <PanelHeading title="Variations" hint={`Default: ${flag.variations[flag.defaultVariationIndex]?.name ?? "—"}`} />
        <div className="divide-y divide-[#eef1ee]">
          {flag.variations.map((variation, index) => (
            <div key={variation.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="text-sm font-medium">{variation.name}</p>
                <code className="mt-1 block break-all font-mono text-xs text-[#7b8881]">
                  {JSON.stringify(variation.value)}
                </code>
              </div>
              <div className="flex items-center gap-2">
                {index === flag.defaultVariationIndex && (
                  <span className="rounded-full bg-[#e5f0ec] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#0b5f59]">
                    Default
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel>
          <PanelHeading
            title="Targeting rules"
            hint={`${flag.rules.filter((rule) => rule.enabled).length} active rule(s), evaluated in order`}
          />
          <RuleEditor flagId={flag.id} rules={flag.rules} variations={flag.variations} />
        </Panel>

        <Panel>
          <PanelHeading title="Percentage rollout" hint="Consistent bucketing per user" />
          <RolloutEditor flagId={flag.id} rollout={flag.rollout} variations={flag.variations} />
        </Panel>
      </div>

      <div className="mt-5">
        <StatsPanel userId={userId} flagId={flag.id} variations={flag.variations} />
      </div>
    </>
  );
}
