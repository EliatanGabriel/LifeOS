import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="dark dashboard-premium space-y-6 bg-background">
      {/* header */}
      <div className="rounded-xl border border-border/60 bg-card px-5 py-4 sm:px-6">
        <Skeleton className="h-8 w-64" /><Skeleton className="mt-2 h-4 w-40" /><Skeleton className="mt-2 h-4 w-80 max-w-full" />
        <div className="mt-4 flex flex-wrap gap-2">{Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-8 w-20" />)}</div>
      </div>
      {/* KPIs */}
      <div className="rounded-xl border border-border/60 bg-card p-4">
        <div className="grid grid-cols-2 gap-px sm:grid-cols-3 xl:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="m-px h-20" />)}</div>
      </div>
      {/* grid */}
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className={`h-52 ${i === 0 || i === 1 ? "sm:col-span-2" : ""}`} />)}
      </div>
    </div>
  );
}
