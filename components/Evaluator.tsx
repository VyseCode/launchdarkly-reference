"use client";

import { useState } from "react";
import { BoltIcon } from "@/components/Icons";

type EnvironmentOption = {
  sdkKey: string;
  name: string;
  label: string;
  projectName: string;
};

type Result = {
  flagKey: string;
  variation: unknown;
  variationIndex: number;
  reason: string;
  valueType: string;
};

const sampleUsers = [
  "user-1042", "user-2087", "user-3315", "user-4190",
  "user-5264", "user-6331", "user-7408", "user-8573",
];

export function Evaluator({
  environments,
  flagKeys,
}: {
  environments: EnvironmentOption[];
  flagKeys: string[];
}) {
  const [sdkKey, setSdkKey] = useState(environments[0]?.sdkKey ?? "");
  const [flagKey, setFlagKey] = useState(flagKeys[0] ?? "new-checkout-flow");
  const [userKey, setUserKey] = useState("user-1042");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [plan, setPlan] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [samples, setSamples] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function evaluate(payload: {
    sdkKey: string;
    flagKey: string;
    user: { key: string; email?: string; country?: string; plan?: string };
  }): Promise<Result> {
    const response = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as Result & { error?: string };
    if (!response.ok) throw new Error(data.error ?? "Evaluation failed");
    return data;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    setSamples([]);
    try {
      const user: { key: string; email?: string; country?: string; plan?: string } = {
        key: userKey,
      };
      if (email) user.email = email;
      if (country) user.country = country;
      if (plan) user.plan = plan;
      setResult(await evaluate({ sdkKey, flagKey, user }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Evaluation failed");
    } finally {
      setBusy(false);
    }
  }

  async function runSamples() {
    setBusy(true);
    setError("");
    setResult(null);
    setSamples([]);
    try {
      const results = await Promise.all(
        sampleUsers.map((key) => evaluate({ sdkKey, flagKey, user: { key } })),
      );
      setSamples(results);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Evaluation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
        <h2 className="text-sm font-semibold">Evaluation request</h2>
        <p className="mt-1 text-xs text-[#7b8881]">
          This endpoint is public by design: it takes an SDK key, not a session.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="eval-sdk" className="mb-1.5 block text-sm font-medium">SDK key</label>
              <select
                id="eval-sdk"
                value={sdkKey}
                onChange={(event) => setSdkKey(event.target.value)}
                className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 font-mono text-xs outline-none focus:border-[#0f766e]"
              >
                {environments.map((environment) => (
                  <option key={environment.sdkKey} value={environment.sdkKey}>
                    {environment.projectName} · {environment.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eval-flag" className="mb-1.5 block text-sm font-medium">Flag key</label>
              <input
                id="eval-flag"
                list="flag-keys"
                value={flagKey}
                onChange={(event) => setFlagKey(event.target.value)}
                required
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="new-checkout-flow"
              />
              <datalist id="flag-keys">
                {flagKeys.map((key) => <option key={key} value={key} />)}
              </datalist>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="eval-user" className="mb-1.5 block text-sm font-medium">User key</label>
              <input
                id="eval-user"
                value={userKey}
                onChange={(event) => setUserKey(event.target.value)}
                required
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="user-1042"
              />
            </div>
            <div>
              <label htmlFor="eval-email" className="mb-1.5 block text-sm font-medium">Email <span className="font-normal text-[#9aa59f]">(optional)</span></label>
              <input
                id="eval-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="ada@example.com"
              />
            </div>
            <div>
              <label htmlFor="eval-country" className="mb-1.5 block text-sm font-medium">Country <span className="font-normal text-[#9aa59f]">(optional)</span></label>
              <input
                id="eval-country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="us"
              />
            </div>
            <div>
              <label htmlFor="eval-plan" className="mb-1.5 block text-sm font-medium">Plan <span className="font-normal text-[#9aa59f]">(optional)</span></label>
              <select
                id="eval-plan"
                value={plan}
                onChange={(event) => setPlan(event.target.value)}
                className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0f766e]"
              >
                <option value="">No plan</option>
                <option value="free">free</option>
                <option value="pro">pro</option>
                <option value="enterprise">enterprise</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={busy || !sdkKey}
              className="inline-flex items-center gap-2 rounded-md bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-50"
            >
              <BoltIcon className="h-4 w-4" /> Evaluate
            </button>
            <button
              type="button"
              onClick={runSamples}
              disabled={busy || !sdkKey}
              className="rounded-md border border-[#d5dcd7] bg-white px-4 py-2.5 text-sm font-medium hover:bg-[#f5f8f5] disabled:opacity-50"
            >
              Sample 8 users
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-[#f0d3cb] bg-[#fdf3f0] px-3 py-2 text-sm text-[#9b3b24]">
            {error}
          </p>
        )}
      </section>

      <div className="space-y-5">
        <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
          <h2 className="text-sm font-semibold">Result</h2>
          {result ? (
            <div className="mt-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#7b8881]">Variation</p>
              <pre className="mt-2 overflow-x-auto rounded-md bg-[#123b36] px-4 py-3 font-mono text-sm text-[#d8f0e6]">
                {JSON.stringify(result.variation, null, 2)}
              </pre>
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#7b8881]">Reason</dt>
                  <dd className="font-mono text-[#35423c]">{result.reason}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#7b8881]">Variation index</dt>
                  <dd className="font-mono tabular-nums text-[#35423c]">{result.variationIndex}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#7b8881]">Type</dt>
                  <dd className="font-mono text-[#35423c]">{result.valueType}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="mt-4 text-sm leading-6 text-[#7b8881]">
              Run an evaluation to see the exact value, variation and reason.
            </p>
          )}
        </section>

        {samples.length > 0 && (
          <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
            <h2 className="text-sm font-semibold">Deterministic sample</h2>
            <p className="mt-1 text-xs text-[#7b8881]">Same inputs always produce the same row.</p>
            <div className="mt-3 space-y-1.5">
              {samples.map((sample, index) => (
                <div key={sampleUsers[index]} className="flex items-center justify-between gap-2 rounded-md bg-[#f7f9f7] px-3 py-2 text-xs">
                  <span className="font-mono text-[#58655e]">{sampleUsers[index]}</span>
                  <span className="font-mono text-[#35423c]">{JSON.stringify(sample.variation)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
