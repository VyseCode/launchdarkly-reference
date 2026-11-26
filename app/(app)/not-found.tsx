import Link from "next/link";
import { EmptyState, PageHeader, PrimaryLink } from "@/components/ui";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <>
      <PageHeader eyebrow="404" title="We could not find that page" />
      <div className="rounded-xl border border-[#e2e6e2] bg-white">
        <EmptyState
          title="Nothing lives at this address"
          description="The flag or project may have been removed, or the link may be out of date."
          action={<PrimaryLink href="/dashboard">Back to overview</PrimaryLink>}
        />
      </div>
      <p className="mt-4 text-center text-xs text-[#9aa59f]">
        <Link href="/flags" className="hover:underline">Browse flags</Link>
      </p>
    </>
  );
}
