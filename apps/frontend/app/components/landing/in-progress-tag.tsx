/** Marks a feature that is planned but not built yet; remove each use as the feature ships. */
export function InProgressTag() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-dashed border-current/50 px-3 py-0.5 text-sm font-medium">
      In progress
    </span>
  );
}
