import type { AnalyzedGithubRepository, CandidateFileContent } from 'shared';

const emptyCheck = { present: false, evidence: [] };

type TestingCounts = Pick<
  AnalyzedGithubRepository['maturitySignals']['testing'],
  'repoTotals' | 'byArea'
>;

/** Builds an analyzed repository for tests, with every check absent by default. */
export function makeRepo({
  id,
  isFork = false,
  met = 0,
  description = null,
  files = [],
  testingCounts = {
    repoTotals: { testFileCount: 0, sourceFileCount: 0, ratio: null },
    byArea: [],
  },
}: {
  id: number;
  isFork?: boolean;
  met?: number;
  description?: string | null;
  files?: CandidateFileContent[];
  testingCounts?: TestingCounts;
}): AnalyzedGithubRepository {
  return {
    repository: {
      id,
      name: `repo-${id}`,
      fullName: `owner/repo-${id}`,
      description,
      htmlUrl: `https://github.com/owner/repo-${id}`,
      topics: [],
      isFork,
      language: null,
    },
    summary: {
      projectShape: 'backend api',
      inferredStack: [],
      totalFiles: 1,
      topLevelFolders: [],
      maxDepth: 1,
      isTreeTruncated: false,
      detectedLanguages: [],
      rootManifests: [],
    },
    detectedAreas: [],
    maturitySignals: {
      testing: { ...emptyCheck, ...testingCounts },
      automation: emptyCheck,
      deployability: emptyCheck,
      documentation: emptyCheck,
      codeStyle: emptyCheck,
      dependencyPinning: emptyCheck,
      coverage: { met, total: 6 },
    },
    architectureSignals: [],
    candidateFilesToInspect: files.map((file) => file.path),
    candidateFileContents: files,
  };
}
