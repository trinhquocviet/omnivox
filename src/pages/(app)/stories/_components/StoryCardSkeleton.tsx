
export function StoryCardSkeleton() {
  return (
    <article className="relative bg-base-100 rounded-2xl p-6 border border-base-200 flex items-center gap-6">
      <div className="flex-1 min-w-0">
        <div className="skeleton h-6 w-3/4 mb-2"></div>
        <div className="skeleton h-4 w-full mb-1"></div>
        <div className="skeleton h-4 w-5/6 mb-4"></div>
        <div className="flex gap-4">
          <div className="skeleton h-4 w-16"></div>
          <div className="skeleton h-4 w-20"></div>
          <div className="skeleton h-4 w-24"></div>
        </div>
      </div>
      <div className="flex gap-2 ml-4">
        <div className="skeleton w-12 h-12 rounded-full"></div>
        <div className="skeleton w-12 h-12 rounded-full"></div>
      </div>
    </article>
  );
}
