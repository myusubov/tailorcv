/** Renders placeholder rows while the repositories load. */
export function RepoListSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-1 motion-reduce:animate-none">
      {['w-32', 'w-44', 'w-28', 'w-40', 'w-36'].map((nameWidth) => (
        <div key={nameWidth} className="flex gap-3 p-3">
          <div className="bg-default mt-0.5 size-5 shrink-0 rounded-md" />
          <div className="flex flex-1 flex-col gap-2.5 pt-1">
            <div className={`bg-default h-3.5 rounded-full ${nameWidth}`} />
            <div className="bg-default h-3 w-4/5 rounded-full" />
            <div className="bg-default h-2.5 w-1/3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
