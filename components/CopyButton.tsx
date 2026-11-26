"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/Icons";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${label} ${copied ? "copied" : "to clipboard"}`}
      title={label}
      className="rounded-md p-1.5 text-[#66736d] transition hover:bg-[#eef1ee] hover:text-[#16211d]"
    >
      {copied ? <CheckIcon className="h-4 w-4 text-[#0f766e]" /> : <CopyIcon className="h-4 w-4" />}
    </button>
  );
}
