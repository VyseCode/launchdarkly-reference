import Link from "next/link";
import type { ReactNode } from "react";
import type { FlagStatus, FlagType } from "@/lib/types";
import { InboxIcon } from "@/components/Icons";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0f766e]">
          {eyebrow}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#66736d]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-[#e2e6e2] bg-white shadow-[0_1px_2px_rgba(20,40,32,0.03)] ${className}`}
    >
      {children}
    </section>
  );
}

export function PanelHeading({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1ee] px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-[#7b8881]">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: FlagStatus }) {
  const styles =
    status === "on"
      ? "border-[#bfe0cf] bg-[#eaf6ef] text-[#136b45]"
      : status === "archived"
        ? "border-[#eddfb8] bg-[#fbf4e2] text-[#8a6413]"
        : "border-[#dfe4e0] bg-[#f2f4f2] text-[#5d6a63]";
  const dot =
    status === "on"
      ? "bg-[#1a8a5a]"
      : status === "archived"
        ? "bg-[#b38318]"
        : "bg-[#97a39c]";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${styles}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

export function TypeBadge({ type }: { type: FlagType }) {
  return (
    <span className="inline-flex rounded border border-[#dfe4e0] bg-[#f7f9f7] px-2 py-1 font-mono text-[11px] text-[#58655e]">
      {type}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2ee] text-[#6f8178]">
        <InboxIcon className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-[#7b8881]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PrimaryLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md bg-[#0f766e] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#0b5f59]"
    >
      {children}
    </Link>
  );
}

export function SecondaryLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md border border-[#d5dcd7] bg-white px-3.5 py-2 text-sm font-medium text-[#35423c] transition hover:bg-[#f5f8f5]"
    >
      {children}
    </Link>
  );
}

export function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between border-t border-[#eef1ee] px-5 py-3"
    >
      <span className="text-xs text-[#7b8881]">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link
            href={hrefFor(page - 1)}
            className="rounded-md border border-[#d5dcd7] px-3 py-1.5 text-xs font-medium hover:bg-[#f5f8f5]"
          >
            Previous
          </Link>
        )}
        {page < pages && (
          <Link
            href={hrefFor(page + 1)}
            className="rounded-md border border-[#d5dcd7] px-3 py-1.5 text-xs font-medium hover:bg-[#f5f8f5]"
          >
            Next
          </Link>
        )}
      </div>
    </nav>
  );
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-[#e2e6e2] bg-white px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7b8881]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-[#7b8881]">{hint}</p>}
    </div>
  );
}

export function formatWhen(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
