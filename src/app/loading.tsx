export default function LibraryLoading() {
  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      {/* Sidebar Skeleton */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-[var(--sidebar-w)] bg-[var(--panel)] border-r border-[var(--line)] p-4 flex-col gap-3">
        <div className="h-9 w-36 rounded-xl bg-[var(--panel2)] animate-pulse mb-2" />
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-8 w-full rounded-xl bg-[var(--panel2)] animate-pulse" />
        ))}
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 md:ml-[var(--sidebar-w)] min-w-0">
        <div className="h-[68px] border-b border-[var(--line)] px-4 md:px-8 flex items-center gap-3">
          <div className="h-10 flex-1 max-w-[540px] rounded-xl bg-[var(--panel2)] animate-pulse" />
          <div className="ml-auto h-9 w-24 rounded-xl bg-[var(--panel2)] animate-pulse" />
        </div>
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 space-y-6">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-[var(--panel2)] animate-pulse" />
            <div className="h-9 w-72 max-w-full rounded-xl bg-[var(--panel2)] animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[260px] rounded-[18px] bg-[var(--panel)] border border-[var(--line)] p-4 flex flex-col gap-3 animate-pulse"
              >
                <div className="h-5 w-20 rounded bg-[var(--panel2)]" />
                <div className="h-5 w-3/4 rounded bg-[var(--panel2)]" />
                <div className="flex-1 rounded-xl bg-[var(--panel2)]" />
                <div className="h-3 w-full rounded bg-[var(--panel2)]" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
