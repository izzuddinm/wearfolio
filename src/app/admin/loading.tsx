export default function AdminLoading() {
  return (
    <div className="flex min-h-screen bg-[#F7F7F7]">
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-[#E5E5E5] bg-white lg:flex">
        <div className="flex h-[76px] flex-col justify-center border-b border-[#E5E5E5] px-6">
          <div className="h-4 w-28 animate-pulse rounded bg-[#E5E5E5]" />
          <div className="mt-2 h-3.5 w-20 animate-pulse rounded-full bg-[#F2F2F2]" />
        </div>
        <div className="space-y-2 p-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 w-full animate-pulse rounded-lg bg-[#F2F2F2]" />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[76px] items-center justify-between border-b border-[#E5E5E5] bg-white px-4 sm:px-8">
          <div className="space-y-1.5">
            <div className="h-5 w-28 animate-pulse rounded bg-[#E5E5E5]" />
            <div className="h-3 w-36 animate-pulse rounded bg-[#F2F2F2]" />
          </div>
        </header>

        <main className="w-full flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="space-y-3 rounded-lg border border-[#E5E5E5] bg-white p-5"
              >
                <div className="h-3 w-24 animate-pulse rounded bg-[#EFEFEF]" />
                <div className="h-7 w-16 animate-pulse rounded bg-[#E5E5E5]" />
                <div className="h-3 w-28 animate-pulse rounded bg-[#F5F5F5]" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="space-y-3 rounded-lg border border-[#E5E5E5] bg-white p-5"
              >
                <div className="h-4 w-36 animate-pulse rounded bg-[#E5E5E5]" />
                {[1, 2, 3, 4].map((r) => (
                  <div key={r} className="h-11 w-full animate-pulse rounded bg-[#F5F5F5]" />
                ))}
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
