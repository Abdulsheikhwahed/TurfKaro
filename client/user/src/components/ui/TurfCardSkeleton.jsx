const TurfCardSkeleton = () => {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-tk-border bg-tk-surface">
      <div className="h-56 bg-tk-surface-2 sm:h-60" />
      <div className="space-y-3 p-5">
        <div className="h-7 w-3/4 rounded bg-tk-surface-2" />
        <div className="h-4 w-full rounded bg-tk-surface-2" />
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded-full bg-tk-surface-2" />
          <div className="h-6 w-16 rounded-full bg-tk-surface-2" />
        </div>
        <div className="h-4 w-1/2 rounded bg-tk-surface-2" />
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="h-11 rounded-full bg-tk-surface-2" />
          <div className="h-11 rounded-full bg-tk-surface-2" />
        </div>
      </div>
    </div>
  );
};

export default TurfCardSkeleton;
