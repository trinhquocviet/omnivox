
export function ModelCardLoading() {
  return (
    <div className="card w-full bg-base-100 shadow-xl border border-base-200">
      <div className="card-body p-6">
        <div className="flex justify-between items-start mb-2">
          <div className="skeleton h-6 w-1/2"></div>
          <div className="skeleton h-10 w-10 rounded-full"></div>
        </div>
        
        {/* Badges */}
        <div className="flex gap-2 mt-2">
          <div className="skeleton h-5 w-20 rounded-full"></div>
          <div className="skeleton h-5 w-24 rounded-full"></div>
        </div>
        
        {/* Features section */}
        <div className="mt-6 space-y-2">
          <div className="skeleton h-4 w-1/3 mb-3"></div>
          <div className="flex flex-wrap gap-2">
            <div className="skeleton h-5 w-16"></div>
            <div className="skeleton h-5 w-20"></div>
            <div className="skeleton h-5 w-14"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
