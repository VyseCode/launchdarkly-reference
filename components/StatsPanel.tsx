import type { VariationDTO } from "@/lib/types";
import { Panel, PanelHeading, formatWhen } from "@/components/ui";
import { getFlagStats } from "@/lib/queries";

export async function StatsPanel({
  userId,
  flagId,
  variations,
}: {
  userId: string;
  flagId: string;
  variations: VariationDTO[];
}) {
  const stats = await getFlagStats(userId, flagId);
  if (!stats) return null;
  const max = Math.max(1, ...Object.values(stats.counts));

  return (
    <Panel>
      <PanelHeading
        title="Evaluation activity"
        hint={`${stats.total.toLocaleString()} evaluations recorded by the local adapter`}
      />
      <div className="space-y-4 px-5 py-4">
        {variations.map((variation, index) => {
          const count = stats.counts[String(index)] ?? 0;
          const share = stats.total ? Math.round((count / stats.total) * 100) : 0;
          return (
            <div key={variation.id}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium">{variation.name}</span>
                <span className="tabular-nums text-[#7b8881]">{count.toLocaleString()} · {share}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#eef1ee]">
                <div
                  className="h-full rounded-full bg-[#0f766e]"
                  style={{ width: `${Math.max(2, (count / max) * 100)}%` }}
                />
              </div>
            </div>
          );
        })}
        {stats.total === 0 && (
          <p className="text-sm text-[#7b8881]">
            No evaluations yet. Use the evaluator to send this flag a user context.
          </p>
        )}
      </div>

      <div className="border-t border-[#eef1ee]">
        <p className="px-5 pt-4 font-mono text-[10px] uppercase tracking-widest text-[#9aa59f]">
          Recent evaluations
        </p>
        {stats.recent.length === 0 ? (
          <p className="px-5 py-4 text-xs text-[#7b8881]">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#eef1ee] px-5">
            {stats.recent.slice(0, 5).map((event, index) => (
              <li key={`${event.at}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <span className="font-mono text-[#58655e]">{event.userKey}</span>
                <span className="text-[#7b8881]">{variations[event.variationIndex]?.name ?? `#${event.variationIndex}`}</span>
                <span className="font-mono text-[10px] text-[#9aa59f]">{event.reason}</span>
                <span className="text-[#9aa59f]">{formatWhen(event.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
