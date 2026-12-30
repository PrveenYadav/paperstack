export default function DocumentLoading() {
  return (
    <div className="fixed inset-0 bg-[var(--bg)] flex flex-col z-40">
      {/* Indeterminate Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-[100] overflow-hidden bg-[var(--accent-light)]">
        <div className="h-full w-1/3 bg-[var(--accent)] animate-[ps-progress_1.1s_ease-in-out_infinite]" />
      </div>

      {/* Header Skeleton */}
      <div className="h-[60px] bg-[var(--panel)] border-b border-[var(--line)] px-4 flex items-center gap-3 animate-pulse">
        <div className="w-9 h-9 rounded-xl bg-[var(--panel2)]" />
        <div className="h-5 w-48 max-w-[40vw] rounded-lg bg-[var(--panel2)]" />
        <div className="ml-auto flex items-center gap-2">
          <div className="h-8 w-28 rounded-lg bg-[var(--panel2)] hidden sm:block" />
          <div className="h-8 w-20 rounded-lg bg-[var(--panel2)]" />
        </div>
      </div>

      {/* Editor/Preview Skeleton */}
      <div className="flex-1 p-4 md:p-10">
        <div className="max-w-[860px] mx-auto h-[72vh] rounded-[18px] bg-[var(--panel)] border border-[var(--line)] p-6 md:p-8 space-y-4 animate-pulse">
          <div className="h-8 w-2/3 rounded-lg bg-[var(--panel2)]" />
          <div className="h-4 w-full rounded bg-[var(--panel2)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--panel2)]" />
          <div className="h-4 w-4/5 rounded bg-[var(--panel2)]" />
          <div className="h-40 w-full rounded-xl bg-[var(--panel2)] mt-6" />
        </div>
      </div>
    </div>
  );
}
