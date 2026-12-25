/** Renders a small outlined label beside a repository name. */
export function RepoTag({ children }: { children: string }) {
  return (
    <span className="border-muted/40 text-muted shrink-0 rounded-md border px-1.5 text-xs font-medium">
      {children}
    </span>
  );
}
