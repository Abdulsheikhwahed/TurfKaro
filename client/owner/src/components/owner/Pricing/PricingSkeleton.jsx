const PricingSkeleton = () => (
  <div className="flex flex-col gap-6" aria-label="Loading pricing studio">
    <div className="flex flex-col gap-2">
      <div className="h-5 w-44 animate-pulse rounded bg-base-300" />
      <div className="h-8 w-72 max-w-full animate-pulse rounded bg-base-300" />
      <div className="h-4 w-full max-w-xl animate-pulse rounded bg-base-300/70" />
    </div>

    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="flex w-[248px] shrink-0 items-center gap-3 rounded-md border border-base-content/10 bg-base-200 p-2.5"
        >
          <div className="h-12 w-12 animate-pulse rounded bg-base-300" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-32 animate-pulse rounded bg-base-300" />
            <div className="h-3 w-20 animate-pulse rounded bg-base-300/70" />
            <div className="h-3 w-28 animate-pulse rounded bg-base-300/50" />
          </div>
        </div>
      ))}
    </div>

    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-24 animate-pulse rounded-md border border-base-content/10 bg-base-200"
        />
      ))}
    </div>

    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="h-80 animate-pulse rounded-md border border-base-content/10 bg-base-200 lg:col-span-5" />
      <div className="h-80 animate-pulse rounded-md border border-base-content/10 bg-base-200 lg:col-span-7" />
    </div>
    <div className="h-72 animate-pulse rounded-md border border-base-content/10 bg-base-200" />
  </div>
);

export default PricingSkeleton;
