"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ToggleButton({
  flagId,
  on,
  disabled = false,
}: {
  flagId: string;
  on: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(on);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    const next = !value;
    try {
      const response = await fetch(`/api/flags/${flagId}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ on: next }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not change the flag state");
        return;
      }
      setValue(next);
      router.refresh();
    } catch {
      setError("Could not reach the server");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={value ? "Turn flag off" : "Turn flag on"}
        disabled={busy || disabled}
        onClick={toggle}
        className={`relative h-6 w-11 rounded-full transition disabled:opacity-50 ${
          value ? "bg-[#0f766e]" : "bg-[#c7cfc9]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            value ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
      {error && <span className="text-[11px] text-[#9b3b24]">{error}</span>}
    </div>
  );
}
