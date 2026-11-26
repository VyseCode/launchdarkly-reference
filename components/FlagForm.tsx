"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FlagDTO, FlagType } from "@/lib/types";
import { CloseIcon, PlusIcon } from "@/components/Icons";

type Option = { id: string; name: string };
type DraftVariation = { name: string; value: string };

const defaults: Record<FlagType, string> = {
  boolean: "false",
  string: "",
  number: "0",
  json: "{}",
};

function initialVariations(flag?: FlagDTO): DraftVariation[] {
  if (!flag) {
    return [
      { name: "Off", value: "false" },
      { name: "On", value: "true" },
    ];
  }
  return flag.variations.map((variation) => ({
    name: variation.name,
    value:
      flag.type === "json"
        ? JSON.stringify(variation.value, null, 2)
        : String(variation.value),
  }));
}

function parseValue(raw: string, type: FlagType): unknown {
  if (type === "boolean") return raw === "true";
  if (type === "number") {
    const value = Number(raw);
    if (!Number.isFinite(value)) throw new Error("Enter a valid number for each variation");
    return value;
  }
  if (type === "json") {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      throw new Error("Enter valid JSON for each variation");
    }
  }
  return raw;
}

export function FlagForm({
  projects,
  flag,
  initialProjectId = "",
}: {
  projects: Option[];
  flag?: FlagDTO;
  initialProjectId?: string;
}) {
  const router = useRouter();
  const editing = Boolean(flag);
  const [type, setType] = useState<FlagType>(flag?.type ?? "boolean");
  const [variations, setVariations] = useState<DraftVariation[]>(() => initialVariations(flag));
  const [touchedKey, setTouchedKey] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function slugify(value: string) {
    return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 63);
  }

  function changeType(next: FlagType) {
    setType(next);
    setVariations((current) => current.map((variation) => ({ ...variation, value: defaults[next] })));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);

    try {
      const payload = {
        projectId: flag?.projectId ?? String(form.get("projectId") ?? ""),
        key: String(form.get("key") ?? ""),
        name: String(form.get("name") ?? ""),
        description: String(form.get("description") ?? ""),
        type,
        variations: variations.map((variation) => ({
          name: variation.name,
          value: parseValue(variation.value, type),
        })),
        defaultVariationIndex: Number(form.get("defaultVariationIndex") ?? 0),
        on: flag?.on ?? false,
        archived: flag?.archived ?? false,
        tags: String(form.get("tags") ?? "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        rules: (flag?.rules ?? []).map((rule) => ({
          attribute: rule.attribute,
          operator: rule.operator,
          values: rule.values,
          variationIndex: rule.variationIndex,
          enabled: rule.enabled,
        })),
        rollout: flag?.rollout ?? { enabled: false, percentage: 0, variationIndex: 0 },
      };

      const response = await fetch(editing ? `/api/flags/${flag?.id}` : "/api/flags", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        error?: string;
        flag?: { id: string };
      };
      if (!response.ok || !data.flag) {
        setError(data.error ?? "Could not save the flag");
        return;
      }
      router.push(`/flags/${data.flag.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the flag");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
          <h2 className="text-sm font-semibold">Flag details</h2>
          <p className="mt-1 text-xs text-[#7b8881]">
            The key is stable and used by the evaluation API.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="flag-name" className="mb-1.5 block text-sm font-medium">Name</label>
              <input
                id="flag-name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                defaultValue={flag?.name ?? ""}
                onChange={(event) => {
                  const keyInput = event.currentTarget.form?.elements.namedItem("key");
                  if (!touchedKey && keyInput instanceof HTMLInputElement) {
                    keyInput.value = slugify(event.target.value);
                  }
                }}
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="New checkout flow"
              />
            </div>
            <div>
              <label htmlFor="flag-key" className="mb-1.5 block text-sm font-medium">Key</label>
              <input
                id="flag-key"
                name="key"
                required
                pattern="[a-z0-9][a-z0-9-]{1,63}"
                defaultValue={flag?.key ?? ""}
                onInput={() => setTouchedKey(true)}
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="new-checkout-flow"
              />
            </div>
            <div>
              <label htmlFor="flag-project" className="mb-1.5 block text-sm font-medium">Project</label>
              <select
                id="flag-project"
                name="projectId"
                required
                defaultValue={flag?.projectId ?? initialProjectId}
                disabled={editing}
                className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] disabled:bg-[#f5f7f5]"
              >
                <option value="">Choose a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="flag-description" className="mb-1.5 block text-sm font-medium">
                Description <span className="font-normal text-[#9aa59f]">(optional)</span>
              </label>
              <textarea
                id="flag-description"
                name="description"
                rows={3}
                maxLength={1000}
                defaultValue={flag?.description ?? ""}
                className="w-full resize-none rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="What does this flag control?"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="flag-tags" className="mb-1.5 block text-sm font-medium">
                Tags <span className="font-normal text-[#9aa59f]">(comma separated)</span>
              </label>
              <input
                id="flag-tags"
                name="tags"
                defaultValue={flag?.tags.join(", ") ?? ""}
                className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                placeholder="checkout, experiment"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Variations</h2>
              <p className="mt-1 text-xs text-[#7b8881]">
                Every user receives one of these values.
              </p>
            </div>
            <div>
              <label htmlFor="flag-type" className="sr-only">Variation type</label>
              <select
                id="flag-type"
                value={type}
                onChange={(event) => changeType(event.target.value as FlagType)}
                className="rounded-md border border-[#d5dcd7] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#0f766e]"
              >
                <option value="boolean">boolean</option>
                <option value="string">string</option>
                <option value="number">number</option>
                <option value="json">json</option>
              </select>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {variations.map((variation, index) => (
              <div key={index} className="rounded-lg border border-[#e8ece8] bg-[#fafbfa] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#9aa59f]">
                    Variation {index + 1}
                  </span>
                  {variations.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setVariations((current) => current.filter((_, i) => i !== index))}
                      aria-label={`Remove variation ${index + 1}`}
                      className="rounded p-1 text-[#7b8881] hover:bg-[#eef1ee]"
                    >
                      <CloseIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`variation-name-${index}`} className="mb-1 block text-xs font-medium">
                      Label
                    </label>
                    <input
                      id={`variation-name-${index}`}
                      value={variation.name}
                      required
                      onChange={(event) =>
                        setVariations((current) =>
                          current.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)),
                        )
                      }
                      className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f766e]"
                      placeholder="On"
                    />
                  </div>
                  <div>
                    <label htmlFor={`variation-value-${index}`} className="mb-1 block text-xs font-medium">
                      Value
                    </label>
                    {type === "boolean" ? (
                      <select
                        id={`variation-value-${index}`}
                        value={variation.value}
                        onChange={(event) =>
                          setVariations((current) =>
                            current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)),
                          )
                        }
                        className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f766e]"
                      >
                        <option value="false">false</option>
                        <option value="true">true</option>
                      </select>
                    ) : type === "json" ? (
                      <textarea
                        id={`variation-value-${index}`}
                        value={variation.value}
                        rows={3}
                        onChange={(event) =>
                          setVariations((current) =>
                            current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)),
                          )
                        }
                        className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#0f766e]"
                      />
                    ) : (
                      <input
                        id={`variation-value-${index}`}
                        type={type === "number" ? "number" : "text"}
                        step="any"
                        value={variation.value}
                        onChange={(event) =>
                          setVariations((current) =>
                            current.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)),
                          )
                        }
                        className="w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f766e]"
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {variations.length < 8 && (
            <button
              type="button"
              onClick={() => setVariations((current) => [...current, { name: `Variation ${current.length + 1}`, value: defaults[type] }])}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-dashed border-[#ccd6d0] px-3 py-2 text-xs font-medium text-[#4d5a54] hover:bg-[#f7f9f7]"
            >
              <PlusIcon className="h-4 w-4" /> Add variation
            </button>
          )}
        </section>
      </div>

      <aside className="space-y-5">
        <section className="rounded-xl border border-[#e2e6e2] bg-white p-5">
          <h2 className="text-sm font-semibold">Default behavior</h2>
          <p className="mt-1 text-xs text-[#7b8881]">
            Used when the flag is off, archived or no rule matches.
          </p>
          <label htmlFor="default-variation" className="mt-4 block text-xs font-medium">
            Default variation
          </label>
          <select
            id="default-variation"
            name="defaultVariationIndex"
            defaultValue={flag?.defaultVariationIndex ?? 0}
            className="mt-1 w-full rounded-md border border-[#d5dcd7] bg-white px-3 py-2 text-sm outline-none focus:border-[#0f766e]"
          >
            {variations.map((variation, index) => (
              <option key={index} value={index}>{variation.name || `Variation ${index + 1}`}</option>
            ))}
          </select>
          <p className="mt-4 text-xs leading-5 text-[#7b8881]">
            The flag starts <strong className="text-[#35423c]">off</strong>. Turn it on from
            the flag page once targeting and rollout are ready.
          </p>
        </section>

        {error && (
          <p role="alert" className="rounded-md border border-[#f0d3cb] bg-[#fdf3f0] px-3 py-2 text-sm text-[#9b3b24]">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-md bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-60"
          >
            {busy ? "Saving…" : editing ? "Save changes" : "Create flag"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-[#d5dcd7] bg-white px-4 text-sm font-medium hover:bg-[#f5f8f5]"
          >
            Cancel
          </button>
        </div>
      </aside>
    </form>
  );
}
