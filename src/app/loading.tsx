export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-16 border-b border-[#E5E5E5] bg-white" />
      <div className="mx-auto max-w-[1680px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center justify-between border-b border-[#E5E5E5] pb-5">
          <div className="space-y-2">
            <div className="h-7 w-44 animate-pulse rounded bg-[#EFEFEF]" />
            <div className="h-4 w-28 animate-pulse rounded bg-[#F4F4F4]" />
          </div>
          <div className="hidden gap-2 sm:flex">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-20 animate-pulse rounded-full bg-[#EFEFEF]" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
            <div key={i} className="space-y-2.5">
              <div className="aspect-[4/5] w-full animate-pulse rounded-lg bg-[#F0F0F0]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-[#F4F4F4]" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-[#EFEFEF]" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-[#EFEFEF]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
