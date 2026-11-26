"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon } from "@/components/Icons";

export function ProjectCreator() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [touchedKey, setTouchedKey] = useState(false);

  function slugify(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 49);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      key: String(form.get("key") ?? ""),
      description: String(form.get("description") ?? ""),
    };
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string; project?: { id: string } };
      if (!response.ok || !data.project) {
        setError(data.error ?? "Could not create the project");
        return;
      }
      setOpen(false);
      setTouchedKey(false);
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-[#0f766e] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#0b5f59]"
      >
        <PlusIcon className="h-4 w-4" />
        New project
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#16211d]/40 px-4 py-10 sm:items-center">
          <div className="w-full max-w-md rounded-xl border border-[#e2e6e2] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Create a project</h2>
                <p className="mt-1 text-xs text-[#7b8881]">
                  Group flags and SDK keys for one product area.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-md p-1.5 text-[#66736d] hover:bg-[#eef1ee]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="project-name" className="mb-1.5 block text-sm font-medium">
                  Project name
                </label>
                <input
                  id="project-name"
                  name="name"
                  required
                  minLength={2}
                  autoFocus
                  onChange={(event) => {
                    if (!touchedKey) {
                      const input = event.currentTarget.form?.elements.namedItem("key");
                      if (input instanceof HTMLInputElement) input.value = slugify(event.target.value);
                    }
                  }}
                  className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                  placeholder="Checkout Experience"
                />
              </div>
              <div>
                <label htmlFor="project-key" className="mb-1.5 block text-sm font-medium">
                  Project key
                </label>
                <input
                  id="project-key"
                  name="key"
                  required
                  pattern="[a-z0-9][a-z0-9-]{1,48}"
                  onInput={() => setTouchedKey(true)}
                  className="w-full rounded-md border border-[#d5dcd7] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                  placeholder="checkout-experience"
                />
              </div>
              <div>
                <label htmlFor="project-description" className="mb-1.5 block text-sm font-medium">
                  Description <span className="font-normal text-[#9aa59f]">(optional)</span>
                </label>
                <textarea
                  id="project-description"
                  name="description"
                  rows={3}
                  maxLength={500}
                  className="w-full resize-none rounded-md border border-[#d5dcd7] px-3 py-2.5 text-sm outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
                  placeholder="What does this project cover?"
                />
              </div>
              {error && (
                <p role="alert" className="rounded-md bg-[#fdf3f0] px-3 py-2 text-sm text-[#9b3b24]">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-[#d5dcd7] px-3.5 py-2 text-sm font-medium hover:bg-[#f5f8f5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-md bg-[#0f766e] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0b5f59] disabled:opacity-60"
                >
                  {busy ? "Creating…" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
