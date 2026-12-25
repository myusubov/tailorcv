export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572A5',
  Java: '#b07219',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  C: '#555555',
  'C++': '#f34b7d',
  'C#': '#178600',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Vue: '#41b883',
  HTML: '#e34c26',
  CSS: '#563d7c',
};

/** Where a user changes repository access or unsuspends the TailorCV GitHub app. */
export const GITHUB_APP_SETTINGS_URL =
  'https://github.com/settings/installations';

/** Marks which repository or file a resume line comes from, in slot order. */
export const RESUME_LINE_COLORS = ['#762366', '#d9481f', '#b07310'] as const;
