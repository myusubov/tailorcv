import { Icon } from '@iconify/react';

/** Shows the empty card that will start analyzing another repository. It does nothing yet. */
export function AddProjectTile() {
  return (
    <button
      type="button"
      className="border-border text-muted hover:border-accent hover:text-accent focus-visible:outline-focus flex h-full min-h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed text-[0.9375rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-54"
    >
      <Icon icon="lucide:plus" className="size-6.5" />
      Add project
    </button>
  );
}
