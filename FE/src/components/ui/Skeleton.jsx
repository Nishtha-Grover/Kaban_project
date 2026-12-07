export function Skeleton({ className = '', style }) {
  return <div aria-hidden="true" className={`skeleton ${className}`.trim()} style={style} />;
}

export function BoardSkeleton() {
  const heights = [132, 164, 148];
  return (
    <div className="grid gap-4 lg:grid-cols-3" aria-label="Loading board">
      {[0, 1, 2].map((col) => (
        <div
          key={col}
          className="rounded-[28px] border-2 border-ink bg-paper/60 p-3 space-y-3"
        >
          <div className="flex items-center gap-2 px-1 py-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-7 w-7 rounded-full" />
          </div>
          {heights.map((h, i) => (
            <Skeleton key={i} className="w-full rounded-[18px] border-2 border-ink/15" style={{ height: h }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-12 gap-6" aria-label="Loading dashboard">
      <Skeleton className="col-span-12 h-[200px] rounded-[28px]" />
      <Skeleton className="col-span-12 lg:col-span-7 h-[320px] rounded-[28px]" />
      <Skeleton className="col-span-12 lg:col-span-5 h-[320px] rounded-[28px]" />
      <div className="col-span-12 grid grid-cols-2 gap-4 md:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[120px] rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}
