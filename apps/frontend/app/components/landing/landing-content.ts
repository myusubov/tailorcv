/**
 * Sample data, lists and the screenshot manifest for the landing page.
 * Product claims follow the Notion user stories; the sample repository and
 * resume are invented and labelled as samples on the page.
 */

export const LANDING_LINKS = {
  source: 'https://github.com/myusubov/tailorcv',
  author: 'https://github.com/myusubov',
} as const;

type LandingAssetKey =
  | 'repoPicker'
  | 'progress'
  | 'pdf'
  | 'editor'
  | 'resumes'
  | 'projects'
  | 'settings';

interface LandingAsset {
  caption: string;
  file: string;
  size: string;
  aspect: string;
  capture: string;
  alt: string;
  /** Set once the file exists in `public/`; the slot then renders the image. */
  src?: string;
}

export const LANDING_ASSETS: Record<LandingAssetKey, LandingAsset> = {
  repoPicker: {
    caption: 'Repository picker',
    file: 'public/images/landing/repo-picker.webp',
    size: '1200 × 900',
    aspect: '4 / 3',
    capture: 'The GitHub step with three repositories selected.',
    alt: 'The TailorCV repository picker with three repositories selected',
  },
  progress: {
    caption: 'Generation progress',
    file: 'public/images/landing/progress.webp (or a short .mp4)',
    size: '1200 × 900',
    aspect: '4 / 3',
    capture: 'A resume page while it generates, showing the current stage.',
    alt: 'A resume generating, with its current stage shown',
  },
  pdf: {
    caption: 'Exported PDF',
    file: 'public/images/landing/pdf.webp',
    size: '1200 × 900',
    aspect: '4 / 3',
    capture: 'A finished sample resume exported as a PDF, open in a viewer.',
    alt: 'A resume exported from TailorCV as a PDF',
  },
  editor: {
    caption: 'Resume editor',
    file: 'public/images/landing/editor.webp',
    size: '2880 × 1800',
    aspect: '16 / 10',
    capture:
      'The split view with a sample resume: sections on the left, live preview on the right.',
    alt: 'The TailorCV editor with resume sections on the left and a live preview on the right',
  },
  resumes: {
    caption: 'Resumes page',
    file: 'public/images/landing/resumes.webp',
    size: '1600 × 1200',
    aspect: '4 / 3',
    capture: 'Several resume cards, including one tailored copy.',
    alt: 'The Resumes page with a card for each resume',
  },
  projects: {
    caption: 'Projects page',
    file: 'public/images/landing/projects.webp',
    size: '1600 × 1200',
    aspect: '4 / 3',
    capture: 'The analyzed repositories with their re-analyze actions.',
    alt: 'The Projects page listing analyzed repositories',
  },
  settings: {
    caption: 'Settings page',
    file: 'public/images/landing/settings.webp',
    size: '1600 × 1200',
    aspect: '4 / 3',
    capture: 'Saved contact, experience and education details.',
    alt: 'The Settings page with saved resume details',
  },
};

type HeroLinkId = 'api' | 'schema' | 'ci';

interface HeroTreeRow {
  label: string;
  depth: number;
  isDirectory: boolean;
  linkId?: HeroLinkId;
  hideOnSmall?: boolean;
}

export const HERO_TREE: HeroTreeRow[] = [
  { label: 'ledger-app/', depth: 0, isDirectory: true },
  { label: 'apps/', depth: 1, isDirectory: true },
  { label: 'api/', depth: 2, isDirectory: true },
  { label: 'src/routes/', depth: 3, isDirectory: true, hideOnSmall: true },
  { label: 'src/controllers/', depth: 3, isDirectory: true },
  {
    label: 'accounts.controller.ts',
    depth: 4,
    isDirectory: false,
    linkId: 'api',
  },
  { label: 'tests/', depth: 3, isDirectory: true, hideOnSmall: true },
  { label: 'web/', depth: 2, isDirectory: true },
  { label: 'app/', depth: 3, isDirectory: true, hideOnSmall: true },
  { label: 'components/', depth: 3, isDirectory: true, hideOnSmall: true },
  {
    label: 'prisma/schema.prisma',
    depth: 1,
    isDirectory: false,
    linkId: 'schema',
  },
  {
    label: '.github/workflows/ci.yml',
    depth: 1,
    isDirectory: false,
    linkId: 'ci',
  },
  {
    label: 'docker-compose.yml',
    depth: 1,
    isDirectory: false,
    hideOnSmall: true,
  },
  { label: 'README.md', depth: 1, isDirectory: false },
];

interface SkillGroup {
  group: string;
  items: string;
}

const SAMPLE_SKILLS: SkillGroup[] = [
  { group: 'Languages', items: 'TypeScript, SQL' },
  { group: 'Frontend', items: 'Next.js, React' },
  { group: 'Backend', items: 'Node.js, Express' },
  { group: 'Databases', items: 'PostgreSQL, Prisma' },
  { group: 'Tools and DevOps', items: 'Docker, GitHub Actions, Vitest' },
];

export const HERO_RESUME = {
  name: 'Sam Rivera',
  contact: ['Berlin', 'sam@example.com'],
  headline: 'Full-Stack TypeScript Engineer | Next.js, Express, PostgreSQL',
  summary:
    'Builds full-stack TypeScript applications with a layered Express API and a Next.js front end. Works with PostgreSQL through Prisma and automated tests in CI.',
  skills: SAMPLE_SKILLS,
  project: {
    name: 'ledger-app',
    description: 'Budgeting app that imports bank statements.',
    tech: 'Next.js, Express, Prisma, PostgreSQL',
    bullets: [
      {
        linkId: 'api',
        text: 'Built a layered Express API with controllers for accounts, transactions and statement imports.',
      },
      {
        linkId: 'schema',
        text: 'Modelled accounts, transactions and spending categories in PostgreSQL with Prisma.',
      },
      {
        linkId: 'ci',
        text: 'Backed the API with 148 test files that run in GitHub Actions on every push.',
      },
    ] satisfies { linkId: HeroLinkId; text: string }[],
  },
};

type Measurement =
  | { label: string; kind: 'text'; value: string }
  | { label: string; kind: 'areas'; areas: { name: string; path: string }[] }
  | { label: string; kind: 'paths'; paths: string[] };

export const MEASUREMENTS: Measurement[] = [
  { label: 'Project shape', kind: 'text', value: 'Full-stack monorepo' },
  {
    label: 'Stack',
    kind: 'text',
    value: 'Next.js, Express, Prisma, PostgreSQL, Docker',
  },
  {
    label: 'Areas',
    kind: 'areas',
    areas: [
      { name: 'Frontend app', path: 'apps/web' },
      { name: 'Backend API', path: 'apps/api' },
      { name: 'Database schema', path: 'prisma' },
      { name: 'CI/CD workflows', path: '.github/workflows' },
    ],
  },
  {
    label: 'Architecture',
    kind: 'text',
    value: 'Layered backend, client/server separation',
  },
  { label: 'Tests', kind: 'text', value: '148 test files' },
  {
    label: 'Key files read',
    kind: 'paths',
    paths: [
      'README.md',
      'prisma/schema.prisma',
      'apps/api/src/controllers/accounts.controller.ts',
      'apps/web/app/layout.tsx',
      'apps/web/app/page.tsx',
    ],
  },
];

interface Step {
  title: string;
  body: string;
  assetId: LandingAssetKey;
  inProgress: boolean;
}

export const STEPS: Step[] = [
  {
    title: 'Connect GitHub and pick up to three repositories',
    body: 'Give the TailorCV GitHub App access to the repositories you choose, private ones included, then select up to three for your resume.',
    assetId: 'repoPicker',
    inProgress: false,
  },
  {
    title: 'It reads them and writes your resume',
    body: 'It maps each repository, reads its key files and writes your headline, summary, skills and projects in the background. Close the tab if you like: the resume is waiting when you come back.',
    assetId: 'progress',
    inProgress: false,
  },
  {
    title: 'Edit side by side, then export a PDF',
    body: 'Change any section on the left and watch the page update on the right. Re-order sections and entries, and download a PDF whenever you want.',
    assetId: 'pdf',
    inProgress: true,
  },
];

type JobSegment = string | { highlight: string };

export const TAILORING = {
  job: {
    title: 'Backend Engineer, Payments',
    segments: [
      'We’re hiring a backend engineer to build the services behind our payments platform. You’ll design APIs in ',
      { highlight: 'Node.js and TypeScript' },
      ', model data in ',
      { highlight: 'PostgreSQL' },
      ' and package services with ',
      { highlight: 'Docker' },
      '. We care about ',
      { highlight: 'automated testing' },
      ' and ship through ',
      { highlight: 'CI' },
      ' several times a day. React experience is a plus.',
    ] satisfies JobSegment[],
  },
  name: HERO_RESUME.name,
  headline: {
    original: HERO_RESUME.headline,
    tailored: 'Backend Engineer | Node.js, Express, PostgreSQL',
  },
  skills: SAMPLE_SKILLS,
  /** DOM indexes of `skills` in their tailored order. */
  skillsTailoredOrder: [2, 3, 0, 4, 1],
  projects: [
    {
      name: 'ledger-app',
      description: 'Budgeting app that imports bank statements',
      tech: 'Next.js, Express, Prisma, PostgreSQL',
      bullet: {
        original:
          'Built a Next.js dashboard and a layered Express API for accounts and transactions.',
        tailored:
          'Built a layered Express API in TypeScript with PostgreSQL models for accounts and transactions.',
      },
    },
    {
      name: 'pixel-board',
      description: 'Shared drawing board that updates live',
      tech: 'Next.js, React, WebSockets',
    },
    {
      name: 'status-ping',
      description: 'Uptime checker with a REST API and alert history',
      tech: 'Node.js, Express, PostgreSQL, Docker',
    },
  ],
  /** DOM indexes of `projects` in their tailored order. */
  projectsTailoredOrder: [0, 2, 1],
};

export const RULES = [
  {
    example: 'Improved API performance by 40%',
    title: 'No numbers it didn’t count',
    body: 'A figure appears only when the analyzer verified it, like the number of test files in a repository.',
  },
  {
    example: 'Senior engineer with 7+ years of experience',
    title: 'No years or seniority',
    body: 'Your code shows what you built, not how long you’ve been building. Experience you add yourself stays as you wrote it.',
  },
  {
    example: 'Kubernetes, Kafka, GraphQL',
    title: 'No skills your code doesn’t show',
    body: 'Tailoring moves the relevant skills up and may drop unrelated ones. It never adds one.',
  },
  {
    example: 'Thrives in a fast-paced environment',
    title: 'Nothing copied from the posting',
    body: 'A tailored copy stresses what the job asks for using your own work, without repeating the job description back.',
  },
];

interface WorkspacePage {
  title: string;
  body: string;
  assetId: LandingAssetKey;
}

export const WORKSPACE_PAGES: WorkspacePage[] = [
  {
    title: 'Resumes',
    body: 'Every resume as a card, with search by name. Start a new tailored copy from here.',
    assetId: 'resumes',
  },
  {
    title: 'Projects',
    body: 'The repositories you’ve analyzed. Add more, or analyze one again after your code changes.',
    assetId: 'projects',
  },
  {
    title: 'Settings',
    body: 'Contact, experience, education, certifications and languages, entered once. Each new resume starts with a copy, so editing one never changes the others.',
    assetId: 'settings',
  },
];

export const FAQS = [
  {
    question: 'Is TailorCV free?',
    answer:
      'Yes. It’s a personal project, so there are no plans and nothing to pay for.',
  },
  {
    question: 'Which repositories can it read?',
    answer:
      'Only the ones you give the TailorCV GitHub App access to, public or private. You choose up to three for each analysis, and you can change the App’s access in your GitHub settings at any time.',
  },
  {
    question: 'What does it read in my code?',
    answer:
      'The file tree of each repository, plus a short list of key files such as the README, the database schema and a few source files. Each file is cut to about 4,000 characters before it’s used.',
  },
  {
    question: 'Which frameworks does it recognize?',
    answer:
      'It recognizes frameworks from their files and folders, including Next.js, Nuxt, Angular, SvelteKit, Astro, NestJS, Django, Spring Boot, ASP.NET Core, Laravel, Ruby on Rails and Express. It also picks up tests, documentation, CI/CD workflows, Docker and infrastructure config.',
  },
  {
    question: 'Which AI writes the resume?',
    answer:
      'Google Gemini, on its free tier. It receives the measurements and the key file excerpts, never your GitHub access. Google may use content sent to its free tier to improve its products.',
  },
  {
    question: 'Will it make things up?',
    answer:
      'It’s told not to: no numbers the analyzer didn’t count, no years of experience, no skills your code doesn’t show. AI can still get things wrong, so read your resume before you send it.',
  },
  {
    question: 'What if a repository can’t be read?',
    answer:
      'TailorCV carries on with the repositories that worked and names the ones that didn’t on your resume page. If none of them could be read, the resume shows what went wrong so you can try again.',
  },
  {
    question: 'Can I edit the resume?',
    answer:
      'Yes, every section. Changes save as you type, and you can re-order sections and entries. The editor is being built now.',
  },
  {
    question: 'Will it get past applicant tracking systems?',
    answer:
      'It uses standard section headings and plain-text skills, which tracking systems read most reliably. No tool can promise a pass, so treat it as a strong start rather than a guarantee.',
  },
];
