const ReviewsSkeleton = () => (
  <div
    className="flex animate-pulse flex-col gap-6"
    aria-busy="true"
    aria-label="Loading reviews"
  >
    <div className="flex flex-col gap-3">
      <div className="h-7 w-72 max-w-full rounded bg-base-300/60" />
      <div className="h-4 w-[28rem] max-w-full rounded bg-base-300/50" />
      <div className="h-9 w-full max-w-md rounded bg-base-300/50" />
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="flex h-32 flex-col justify-between rounded-md border border-base-content/10 bg-base-200 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded bg-base-300/60" />
            <div className="h-4 w-16 rounded bg-base-300/50" />
          </div>
          <div className="h-8 w-24 rounded bg-base-300/60" />
          <div className="h-3 w-36 rounded bg-base-300/50" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-5">
        <div className="h-5 w-40 rounded bg-base-300/60" />
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="flex items-center gap-2">
            <div className="h-3 w-8 rounded bg-base-300/60" />
            <div className="h-2 flex-1 rounded-full bg-base-300/50" />
            <div className="h-3 w-8 rounded bg-base-300/50" />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-2 border-t border-base-content/10 pt-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-9 rounded bg-base-300/50" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-7">
        <div className="h-5 w-48 rounded bg-base-300/60" />
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <div className="h-9 w-9 rounded bg-base-300/60" />
            <div className="h-4 flex-1 rounded bg-base-300/50" />
            <div className="h-4 w-14 rounded bg-base-300/50" />
            <div className="h-4 w-16 rounded bg-base-300/50" />
          </div>
        ))}
      </div>
    </div>

    <div className="h-16 rounded-md border border-base-content/10 bg-base-200" />

    {[0, 1, 2].map((item) => (
      <div
        key={item}
        className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-md bg-base-300/60" />
          <div className="flex flex-col gap-2">
            <div className="h-4 w-48 rounded bg-base-300/60" />
            <div className="h-3 w-64 rounded bg-base-300/50" />
          </div>
        </div>
        <div className="h-4 w-full rounded bg-base-300/50" />
        <div className="h-4 w-3/4 rounded bg-base-300/50" />
      </div>
    ))}
  </div>
);

export default ReviewsSkeleton;
