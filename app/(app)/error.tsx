"use client";

import { useEffect } from "react";
import { RefreshIcon } from "@/components/Icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Workspace error:", error);
  }, [error]);

  return (
    <div className="rounded-xl border border-[#f0d3cb] bg-white px-6 py-14 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9b3b24]">
        Something went wrong
      </p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">
        This view could not be loaded
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#66736d]">
        The request did not complete. Your settings are safe — try again, and
        reload the page if the problem continues.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5f59]"
      >
        <RefreshIcon className="h-4 w-4" /> Try again
      </button>
    </div>
  );
}
