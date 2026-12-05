export default function ProductDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#F7F7F7]">
      <div className="h-16 border-b border-[#E5E5E5] bg-white" />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <div className="mb-3 h-4 w-32 animate-pulse rounded bg-[#E5E5E5]" />
        <div className="grid gap-6 rounded-lg border border-[#E5E5E5] bg-white p-4 sm:p-6 md:grid-cols-12 lg:gap-8">
          <div className="flex flex-col-reverse gap-3 md:col-span-6 md:h-[min(68dvh,560px)] md:flex-row">
            <div className="flex gap-2 md:w-[76px] md:flex-col">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-16 w-16 shrink-0 animate-pulse rounded-md bg-[#EFEFEF] md:h-[74px] md:w-full"
                />
              ))}
            </div>
            <div className="aspect-[4/5] flex-1 animate-pulse rounded-md bg-[#EFEFEF] md:aspect-auto md:h-full" />
          </div>
          <div className="space-y-4 md:col-span-6">
            <div className="h-3 w-24 animate-pulse rounded bg-[#EFEFEF]" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-[#E5E5E5]" />
            <div className="h-7 w-40 animate-pulse rounded bg-[#E5E5E5]" />
            <div className="h-20 w-full animate-pulse rounded bg-[#F5F5F5]" />
            <div className="flex gap-2 pt-2">
              <div className="h-10 w-20 animate-pulse rounded-md bg-[#EFEFEF]" />
              <div className="h-10 w-20 animate-pulse rounded-md bg-[#EFEFEF]" />
              <div className="h-10 w-20 animate-pulse rounded-md bg-[#EFEFEF]" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-4">
              <div className="h-12 animate-pulse rounded-md bg-[#E5E5E5]" />
              <div className="h-12 animate-pulse rounded-md bg-[#111111]/15" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
