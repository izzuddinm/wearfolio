export default function ProductDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F7]">
      <div className="h-16 border-b border-[#E5E5E5] bg-white" />
      <main className="mx-auto w-full max-w-[1520px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-6 h-4 w-36 animate-pulse rounded bg-[#E5E5E5]" />
        <div className="grid gap-8 rounded-lg border border-[#E5E5E5] bg-white p-5 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="aspect-[4/5] w-full animate-pulse rounded-md bg-[#EFEFEF]" />
          </div>
          <div className="space-y-4 lg:col-span-6">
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
