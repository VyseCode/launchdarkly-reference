"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RolloutDTO, VariationDTO } from "@/lib/types";

export function RolloutEditor({
  flagId,
  rollout,
  variations,
}: {
  flagId: string;
  rollout: RolloutDTO;
  variations: VariationDTO[];
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(rollout.enabled);
  const [percentage, setPercentage] = useState(rollout.percentage);
  const [variationIndex, setVariationIndex] = useState(rollout.variationIndex);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/flags/${flagId}/rollout`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, percentage, variationIndex }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save rollout");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="h-4 w-4 accent-[#0f766e]"
            aria-label="Enable percentage rollout"
          />
          Enable percentage rollout
        </label>
        <span className="text-xs text-[#7b8881]">
          Applied only when no targeting rule matches.
        </span>
      </div>

      <div className={`mt-5 grid gap-4 sm:grid-cols-2 ${enabled ? "" : "opacity-50"}`}>
        <div>
          <label htmlFor="rollout-percentage" className="mb-1.5 block text-sm font-medium">
            Percentage: <span className="font-mono tabular-nums">{percentage}%</span>
          </label>
          <input
            id="rollout-percentage"
            type="range"
            min={0}
            max={100}
            value={percentage}
            disabled={!enabled}
            onChange={(event) => setPercentage(Number(event.target.value))}
            className="w-full accent-[#0f766e]"
          />
          <input
            type="number"
            min={0}
            max={100}
            value={percentage}
            disabled={!enabled}
            onChange={(event) => setPercentage(Number(event.target.value))}
            aria-label="Rollout percentage"
            className="mt-2 w-24 rounded-md border border-[#d5dcd7] px-2.5 py-1.5 text-sm outline-none focus:border-[#0f766e]"
          />
        </div>
        <div>
          <label htmlFor="rollout-variation" className="mb-1.5 block text-sm font-medium">
            Variation for selected users
          </label>
          <select
            id="rollout-variation"
            value={variationIndex}
            disabled={!enabled}
            onChange={(event) => setVariationIndex(Number(event.target.value))}
            className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f766e] disabled:bg-[#f5f7f5]"
          >
            {variations.map((variation, index) => (
              <option key={variation.id} value={index}>{variation.name}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-[#7b8881]">
        Bucketing uses a deterministic hash of the flag key and user key. The same
        user always receives the same result at the same percentage.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="rounded-md bg-[#0f766e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save rollout"}
        </button>
        {error && <p role="alert" className="text-xs text-[#9b3b24]">{error}</p>}
      </div>
    </div>
  );
}
