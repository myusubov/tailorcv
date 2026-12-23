/**
 * Sample data, lists and the screenshot manifest for the landing page.
 * Product claims follow the Notion user stories; the sample repository, resume
 * and job postings are invented and labelled as samples on the page.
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

interface ThreadBand {
  file: string;
  /** What this file contributes to the sample resume. */
  wrote: string;
  color: string;
  /** Where the band stops on the cloth, as a share of its height from the top. */
  end: number;
}

/** Hero threads, top to bottom. Each band meets the cloth at the lines that file supports. */
export const THREAD_BANDS: ThreadBand[] = [
  {
    file: 'README.md',
    wrote: 'Headline and summary',
    color: '#ffd42e',
    end: 0.3125,
  },
  {
    file: 'next.config.ts',
    wrote: 'Skills',
    color: '#8fc1ff',
    end: 0.54,
  },
  {
    file: 'accounts.controller.ts',
    wrote: 'The Express API',
    color: '#ff7a5c',
    end: 0.7125,
  },
  {
    file: 'schema.prisma',
    wrote: 'The data models',
    color: '#ffabc8',
    end: 0.8025,
  },
  {
    file: 'ci.yml',
    wrote: 'Tests on every push',
    color: '#7fe3b4',
    end: 1,
  },
];

/** Returns where a band begins on the cloth, on the same scale as `end`. */
export function getBandStart(band: number) {
  return band === 0 ? 0 : THREAD_BANDS[band - 1].end;
}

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

/** The sample resume printed on the hero cloth. Lines are positioned to match `THREAD_BANDS`. */
export const CLOTH_PRINT = {
  name: 'Sam Rivera',
  contact: 'Berlin   sam@example.com',
  headline: 'Full-Stack TypeScript Engineer',
  summary:
    'Builds TypeScript apps with a layered Express API, a Next.js front end and PostgreSQL through Prisma, tested in CI on every push.',
  skills: SAMPLE_SKILLS,
  project: {
    name: 'ledger-app',
    tech: 'Next.js, Express, Prisma',
    bullets: [
      'Built a layered Express API for accounts, transactions and statement imports.',
      'Modelled accounts, transactions and categories in PostgreSQL with Prisma.',
      'Backed the API with 148 test files that run in GitHub Actions on every push.',
    ],
  },
};

interface Measurement {
  label: string;
  value: string;
  detail: string;
  paths?: string[];
}

/** What the analyzer records for the sample repository, in the order the tape reaches it. */
export const MEASUREMENTS: Measurement[] = [
  {
    label: 'Shape',
    value: 'Full-stack monorepo',
    detail: 'Worked out from the file tree, before any code is read.',
  },
  {
    label: 'Stack',
    value: 'Next.js, Express, Prisma, PostgreSQL, Docker',
    detail: 'Recognized from config files and folders.',
  },
  {
    label: 'Areas',
    value: 'Frontend, API, database, CI/CD',
    detail: 'Each one tied to the folder it lives in.',
    paths: ['apps/web', 'apps/api', 'prisma', '.github/workflows'],
  },
  {
    label: 'Architecture',
    value: 'Layered backend',
    detail: 'Client and server are kept apart.',
  },
  {
    label: 'Tests',
    value: '148 test files',
    detail: 'Counted, so this number is allowed on the resume.',
  },
  {
    label: 'Key files',
    value: '5 files read',
    detail: 'A short list, not the whole repository.',
    paths: [
      'README.md',
      'prisma/schema.prisma',
      'accounts.controller.ts',
      'app/layout.tsx',
      'app/page.tsx',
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

type JobSegment = string | { mark: string };

interface TailoredJob {
  id: string;
  title: string;
  posting: JobSegment[];
  headline: string;
  /** Indexes into `TAILORING.skills`, in the order this copy shows them. */
  skills: number[];
  /** Indexes into `TAILORING.projects`, in the order this copy shows them. */
  projects: number[];
  bullet: string;
}

export const TAILORING = {
  name: CLOTH_PRINT.name,
  skills: SAMPLE_SKILLS,
  projects: [
    {
      name: 'ledger-app',
      description: 'Budgeting app that imports bank statements',
      tech: 'Next.js, Express, Prisma, PostgreSQL',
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
  jobs: [
    {
      id: 'backend',
      title: 'Backend Engineer',
      posting: [
        'Build the services behind our payments platform. You’ll design APIs in ',
        { mark: 'Node.js and TypeScript' },
        ', model data in ',
        { mark: 'PostgreSQL' },
        ' and package services with ',
        { mark: 'Docker' },
        '.',
      ],
      headline: 'Backend Engineer | Node.js, Express, PostgreSQL',
      skills: [2, 3, 0, 4, 1],
      projects: [0, 2, 1],
      bullet:
        'Built a layered Express API in TypeScript with PostgreSQL models for accounts and transactions.',
    },
    {
      id: 'frontend',
      title: 'Frontend Engineer',
      posting: [
        'Own the screens our customers use all day. We work in ',
        { mark: 'React' },
        ' and ',
        { mark: 'Next.js' },
        ', write ',
        { mark: 'TypeScript' },
        ' everywhere and care about ',
        { mark: 'live updates' },
        ' that feel instant.',
      ],
      headline: 'Frontend Engineer | React, Next.js, TypeScript',
      skills: [1, 0, 4, 2, 3],
      projects: [1, 0, 2],
      bullet:
        'Built a Next.js dashboard in TypeScript for accounts, transactions and statement imports.',
    },
    {
      id: 'platform',
      title: 'Platform Engineer',
      posting: [
        'Keep our releases boring. You’ll look after ',
        { mark: 'CI pipelines' },
        ', ',
        { mark: 'Docker' },
        ' images and ',
        { mark: 'uptime monitoring' },
        ', and help every team trust its ',
        { mark: 'automated tests' },
        '.',
      ],
      headline: 'Platform Engineer | Docker, GitHub Actions, Node.js',
      skills: [4, 2, 0, 3, 1],
      projects: [2, 0, 1],
      bullet:
        'Set up GitHub Actions to run 148 test files on every push, with services packaged in Docker.',
    },
  ] as TailoredJob[],
};

/** `cut` is where the shears go through the claim, as a percentage of its width. */
export const RULES = [
  {
    example: 'Improved API performance by 40%',
    color: '#ffd42e',
    cut: 62,
    title: 'No numbers it didn’t count',
    body: 'A figure appears only when the analyzer verified it, like the number of test files in a repository.',
  },
  {
    example: 'Senior engineer with 7+ years of experience',
    color: '#8fc1ff',
    cut: 44,
    title: 'No years or seniority',
    body: 'Your code shows what you built, not how long you’ve been building. Experience you add yourself stays as you wrote it.',
  },
  {
    example: 'Kubernetes, Kafka, GraphQL',
    color: '#ffabc8',
    cut: 57,
    title: 'No skills your code doesn’t show',
    body: 'Tailoring moves the relevant skills up and may drop unrelated ones. It never adds one.',
  },
  {
    example: 'Thrives in a fast-paced environment',
    color: '#7fe3b4',
    cut: 38,
    title: 'Nothing copied from the posting',
    body: 'A tailored copy stresses what the job asks for using your own work, without repeating the job description back.',
  },
];

interface WorkspacePage {
  title: string;
  body: string;
  assetId: LandingAssetKey;
  isWide?: boolean;
}

export const WORKSPACE_PAGES: WorkspacePage[] = [
  {
    title: 'The editor',
    body: 'Sections on the left, the finished page on the right, updating as you type. Re-order any of the nine sections, leave the ones you don’t need empty, and export a PDF as often as you like.',
    assetId: 'editor',
    isWide: true,
  },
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
