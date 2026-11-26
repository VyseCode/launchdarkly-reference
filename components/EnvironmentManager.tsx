"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { KeyIcon, PlusIcon, RefreshIcon } from "@/components/Icons";

type Env = { id: string; name: string; label: string; sdkKey: string };

export function EnvironmentManager({
  projectId,
  environments,
}: {
  projectId: string;
  environments: Env[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(environments);
  const [name, setName] = useState("development");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rotating, setRotating] = useState("");

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${projectId}/environments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, label }),
      });
      const data = (await response.json()) as { error?: string; environment?: Env };
      if (!response.ok || !data.environment) {
        setError(data.error ?? "Could not add the environment");
        return;
      }
      setItems((current) => [...current, data.environment as Env].sort((a, b) => a.name.localeCompare(b.name)));
      setName("development");
      setLabel("");
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  async function rotate(environment: Env) {
    setRotating(environment.id);
    setError("");
    try {
      const response = await fetch(`/api/environments/${environment.id}/rotate-key`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string; sdkKey?: string };
      if (!response.ok || !data.sdkKey) {
        setError(data.error ?? "Could not rotate the key");
        return;
      }
      setItems((current) =>
        current.map((item) => (item.id === environment.id ? { ...item, sdkKey: data.sdkKey as string } : item)),
      );
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setRotating("");
    }
  }

  const available = ["development", "staging", "production"].filter(
    (option) => !items.some((item) => item.name === option),
  );

  return (
    <div>
      <div className="divide-y divide-[#eef1ee]">
        {items.map((environment) => (
          <div key={environment.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold capitalize">{environment.name}</p>
                <p className="text-xs text-[#7b8881]">
                  {environment.label || "No description"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => rotate(environment)}
                disabled={rotating === environment.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d5dcd7] px-2.5 py-1.5 text-xs font-medium hover:bg-[#f5f8f5] disabled:opacity-50"
              >
                <RefreshIcon className="h-3.5 w-3.5" />
                {rotating === environment.id ? "Rotating…" : "Rotate key"}
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-2 rounded-md border border-[#e2e6e2] bg-[#f7f9f7] px-3 py-2">
              <KeyIcon className="h-4 w-4 shrink-0 text-[#7b8881]" />
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#35423c]">
                {environment.sdkKey}
              </code>
              <CopyButton value={environment.sdkKey} label={`Copy ${environment.name} SDK key`} />
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="px-5 py-6 text-sm text-[#7b8881]">
            No environments yet. Add one below to get an SDK key.
          </p>
        )}
      </div>

      <form onSubmit={create} className="flex flex-col gap-3 border-t border-[#eef1ee] bg-[#fafbfa] px-5 py-4 sm:flex-row sm:items-end">
        <div className="sm:w-44">
          <label htmlFor="env-name" className="mb-1 block text-xs font-medium">
            Environment
          </label>
          <select
            id="env-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
          >
            {available.length === 0 && <option value={name}>{name}</option>}
            {["development", "staging", "production"].map((option) => (
              <option key={option} value={option} disabled={!available.includes(option)}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label htmlFor="env-label" className="mb-1 block text-xs font-medium">
            Label <span className="font-normal text-[#9aa59f]">(optional)</span>
          </label>
          <input
            id="env-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={80}
            className="w-full rounded-md border border-[#d5dcd7] bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0f766e]"
            placeholder="Release candidate"
          />
        </div>
        <button
          type="submit"
          disabled={busy || available.length === 0}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0f766e] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" />
          {busy ? "Adding…" : "Add"}
        </button>
      </form>
      {error && <p role="alert" className="px-5 pb-4 text-xs text-[#9b3b24]">{error}</p>}
    </div>
  );
}
