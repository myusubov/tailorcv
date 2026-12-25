import { GITHUB_APP_SETTINGS_URL } from '@/lib/constants/github';

/** Explains an empty list: either the search found nothing, or TailorCV has no access yet. */
export function RepoListEmpty({ searchQuery }: { searchQuery: string }) {
  if (searchQuery.trim()) {
    return (
      <p className="text-muted px-3 py-10 text-center text-sm wrap-anywhere">
        No repositories match “{searchQuery}”.
      </p>
    );
  }

  return (
    <p className="text-muted px-3 py-10 text-center text-sm text-balance">
      TailorCV can’t see any of your repositories yet. Give it access in your{' '}
      <a
        href={GITHUB_APP_SETTINGS_URL}
        target="_blank"
        rel="noreferrer"
        className="text-foreground font-medium underline underline-offset-4"
      >
        GitHub settings
      </a>
      , then reload this page.
    </p>
  );
}
