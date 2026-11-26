"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RuleAttribute, RuleDTO, RuleOperator, VariationDTO } from "@/lib/types";
import { ArrowUpRightIcon, CloseIcon, PlusIcon } from "@/components/Icons";

type DraftRule = RuleDTO;

export function RuleEditor({
  flagId,
  rules,
  variations,
}: {
  flagId: string;
  rules: RuleDTO[];
  variations: VariationDTO[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<DraftRule[]>(rules);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(index: number, patch: Partial<DraftRule>) {
    setDraft((current) =>
      current.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)),
    );
    setDirty(true);
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setDraft((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/flags/${flagId}/rules`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rules: draft.map((rule) => ({
            ...(rule.id ? { id: rule.id } : {}),
            attribute: rule.attribute,
            operator: rule.operator,
            values: rule.values,
            variationIndex: rule.variationIndex,
            enabled: rule.enabled,
          })),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save targeting rules");
        return;
      }
      setDirty(false);
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-5 py-4">
      <p className="text-xs leading-5 text-[#7b8881]">
        Rules are evaluated top to bottom. The first match wins; if none match,
        the rollout or default variation applies.
      </p>

      {draft.length === 0 && (
        <p className="mt-4 rounded-md border border-dashed border-[#ccd6d0] px-4 py-5 text-center text-sm text-[#7b8881]">
          No targeting rules yet. Everyone receives the rollout or default variation.
        </p>
      )}

      <div className="mt-4 space-y-3">
        {draft.map((rule, index) => (
          <div key={rule.id || `new-${index}`} className="rounded-lg border border-[#e8ece8] bg-[#fafbfa] p-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-[#9aa59f]">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#e5f0ec] text-[#0b5f59]">
                  {index + 1}
                </span>
                Priority {index + 1}
              </span>
              <div className="flex items-center gap-1">
                <label className="flex items-center gap-1.5 text-xs text-[#58655e]">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(event) => update(index, { enabled: event.target.checked })}
                    className="h-4 w-4 accent-[#0f766e]"
                    aria-label={`Rule ${index + 1} enabled`}
                  />
                  Enabled
                </label>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move rule ${index + 1} up`} className="rounded p-1 text-[#66736d] hover:bg-[#eef1ee] disabled:opacity-30">
                  <span className="block -rotate-90"><ArrowUpRightIcon className="h-4 w-4" /></span>
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === draft.length - 1} aria-label={`Move rule ${index + 1} down`} className="rounded p-1 text-[#66736d] hover:bg-[#eef1ee] disabled:opacity-30">
                  <span className="block rotate-90"><ArrowUpRightIcon className="h-4 w-4" /></span>
                </button>
                <button type="button" onClick={() => { setDraft((current) => current.filter((_, i) => i !== index)); setDirty(true); }} aria-label={`Remove rule ${index + 1}`} className="rounded p-1 text-[#9b3b24] hover:bg-[#fdf3f0]">
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor={`rule-attr-${index}`} className="mb-1 block text-xs font-medium">Attribute</label>
                <select
                  id={`rule-attr-${index}`}
                  value={rule.attribute}
                  onChange={(event) => update(index, { attribute: event.target.value as RuleAttribute })}
                  className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
                >
                  <option value="email">email</option>
                  <option value="country">country</option>
                  <option value="plan">plan</option>
                </select>
              </div>
              <div>
                <label htmlFor={`rule-op-${index}`} className="mb-1 block text-xs font-medium">Operator</label>
                <select
                  id={`rule-op-${index}`}
                  value={rule.operator}
                  onChange={(event) => update(index, { operator: event.target.value as RuleOperator })}
                  className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
                >
                  <option value="equals">equals</option>
                  <option value="notEquals">not equals</option>
                  <option value="in">in</option>
                  <option value="contains">contains</option>
                </select>
              </div>
              <div>
                <label htmlFor={`rule-values-${index}`} className="mb-1 block text-xs font-medium">Values</label>
                <input
                  id={`rule-values-${index}`}
                  value={rule.values.join(", ")}
                  onChange={(event) => update(index, { values: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })}
                  className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
                  placeholder="enterprise, pro"
                />
              </div>
              <div>
                <label htmlFor={`rule-var-${index}`} className="mb-1 block text-xs font-medium">Serve variation</label>
                <select
                  id={`rule-var-${index}`}
                  value={rule.variationIndex}
                  onChange={(event) => update(index, { variationIndex: Number(event.target.value) })}
                  className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
                >
                  {variations.map((variation, i) => (
                    <option key={variation.id} value={i}>{variation.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDraft((current) => [
              ...current,
              { id: "", attribute: "email", operator: "equals", values: [""], variationIndex: 0, enabled: true },
            ]);
            setDirty(true);
          }}
          disabled={draft.length >= 20}
          className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-[#ccd6d0] px-3 py-2 text-xs font-medium text-[#4d5a54] hover:bg-[#f7f9f7] disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" /> Add rule
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || busy}
          className="rounded-md bg-[#0f766e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-50"
        >
          {busy ? "Saving…" : dirty ? "Save rule order" : "Saved"}
        </button>
        {dirty && <span className="text-xs text-[#a16207]">Unsaved changes</span>}
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-[#9b3b24]">{error}</p>}
    </div>
  );
}
