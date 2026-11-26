export default function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Loading workspace…</span>
      <div className="mb-7">
        <div className="h-3 w-32 rounded bg-[#e2e6e2]" />
        <div className="mt-3 h-8 w-64 rounded bg-[#e8ece8]" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-[#eef1ee]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="rounded-xl border border-[#e2e6e2] bg-white px-5 py-4">
            <div className="h-3 w-20 rounded bg-[#eef1ee]" />
            <div className="mt-3 h-7 w-16 rounded bg-[#e8ece8]" />
          </div>
        ))}
      </div>
      <div className="mt-5 h-72 rounded-xl border border-[#e2e6e2] bg-white" />
    </div>
  );
}
