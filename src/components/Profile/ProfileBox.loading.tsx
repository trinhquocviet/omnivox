
export function ProfileBoxLoading() {
  return (
    <div className="bg-base-100 p-5 rounded-2xl flex items-center justify-between gap-4 border border-base-content/5 shadow-sm">
      <div className="flex flex-col gap-3 flex-1">
        <div className="flex items-center gap-3">
          <div className="skeleton h-6 w-1/3"></div>
          <div className="flex gap-2 shrink-0">
            <div className="skeleton h-5 w-14 rounded-md"></div>
            <div className="skeleton h-5 w-20 rounded-md"></div>
          </div>
        </div>
        <div className="skeleton h-4 w-3/4"></div>
        <div className="skeleton h-3 w-1/2 mt-1"></div>
      </div>
      <div className="skeleton h-10 w-32 rounded-full shrink-0"></div>
    </div>
  );
}
