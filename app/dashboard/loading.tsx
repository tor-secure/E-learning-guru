export default function DashboardLoading() {
  return (
    <div className="flex h-dvh overflow-hidden bg-[#f0f7f6]">
      <div className="hidden w-64 shrink-0 bg-[#0c2340] lg:block" />
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="h-16 shrink-0 border-b border-[#e2edf0] bg-white" />
        <div className="flex-1 overflow-y-auto px-7 py-6">
          <div className="mx-auto max-w-[1400px] space-y-5">
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-[20px] bg-white ring-1 ring-[#eef3f4]" />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="col-span-2 h-52 animate-pulse rounded-[22px] bg-[#0c2340]/10" />
              <div className="h-52 animate-pulse rounded-[22px] bg-white ring-1 ring-[#eef3f4]" />
            </div>
            <div className="h-32 animate-pulse rounded-[22px] bg-white ring-1 ring-[#eef3f4]" />
          </div>
        </div>
      </div>
    </div>
  );
}
