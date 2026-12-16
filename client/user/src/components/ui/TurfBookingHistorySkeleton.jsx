const TurfBookingHistorySkeleton = () => {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] animate-pulse flex-col gap-7 px-4 pb-16 pt-2 md:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-9 w-56 rounded-lg bg-tk-surface-2" />
          <div className="h-4 w-80 max-w-full rounded bg-tk-surface-2" />
        </div>
        <div className="h-10 w-44 rounded-full bg-tk-surface-2" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="flex items-center justify-between rounded-2xl border border-tk-border bg-tk-surface p-5"
          >
            <div className="space-y-2">
              <div className="h-3.5 w-28 rounded bg-tk-surface-2" />
              <div className="h-8 w-16 rounded bg-tk-surface-2" />
            </div>
            <div className="h-10 w-10 rounded-full bg-tk-surface-2" />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-8 w-24 rounded-full bg-tk-surface-2" />
          ))}
        </div>
        <div className="h-10 w-full rounded-full bg-tk-surface-2 sm:max-w-xs" />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="overflow-hidden rounded-2xl border border-tk-border bg-tk-surface"
          >
            <div className="flex flex-col sm:flex-row">
              <div className="aspect-video bg-tk-surface-2 sm:aspect-auto sm:w-44" />
              <div className="flex-1 space-y-3 p-5">
                <div className="h-3 w-20 rounded bg-tk-surface-2" />
                <div className="h-5 w-3/4 rounded bg-tk-surface-2" />
                <div className="h-4 w-1/2 rounded bg-tk-surface-2" />
                <div className="h-4 w-full rounded bg-tk-surface-2" />
              </div>
            </div>
            <div className="h-14 border-t border-tk-border bg-tk-bg/60" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default TurfBookingHistorySkeleton;
