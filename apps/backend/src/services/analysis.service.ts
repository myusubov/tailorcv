import type { AnalyzedGithubRepository } from 'shared';
import { prisma } from '../lib';
import type { Prisma } from '../../prisma/generated/client/client.js';
import type {
  AnalysisListItem,
  GetStoredAnalysesInput,
  ListAnalysesForUserInput,
  StoreAnalysesInput,
} from '../types/analysis';

/**
 * Stores one analysis row per analyzed repository, replacing the row the user
 * already has for that repository.
 */
export async function storeAnalyses({ userId, summaries }: StoreAnalysesInput) {
  return prisma.$transaction(
    summaries.map((summary) => {
      const { repository, candidateFileContents, ...analyzerOutput } = summary;
      // The shared interfaces have no index signature, so Prisma's JSON type
      // rejects them although they hold only plain JSON values.
      const data = {
        repository,
        ...analyzerOutput,
      } as unknown as Prisma.InputJsonObject;
      const fileContents =
        candidateFileContents as unknown as Prisma.InputJsonArray;
      return prisma.analysis.upsert({
        where: {
          userId_githubRepoId: {
            userId,
            githubRepoId: String(repository.id),
          },
        },
        create: {
          userId,
          githubRepoId: String(repository.id),
          fileContents,
          repoFullName: repository.fullName,
          data,
        },
        update: {
          fileContents,
          repoFullName: repository.fullName,
          data,
        },
      });
    }),
  );
}

/**
 * Returns one summary per repository that has a stored analysis, shaped like
 * the summaries `storeAnalyses` received.
 */
export async function getStoredAnalyses({
  userId,
  repoIds,
}: GetStoredAnalysesInput): Promise<AnalyzedGithubRepository[]> {
  const rows = await prisma.analysis.findMany({
    where: {
      userId,
      githubRepoId: {
        in: repoIds,
      },
    },
  });

  return rows.map((row) => {
    // storeAnalyses wrote plain objects of these shapes into the JSON columns.
    const data = row.data as unknown as Omit<
      AnalyzedGithubRepository,
      'candidateFileContents'
    >;
    const candidateFileContents =
      row.fileContents as unknown as AnalyzedGithubRepository['candidateFileContents'];
    return { ...data, candidateFileContents };
  });
}

/** Returns the user's analyzed repositories, last analyzed first, with only the fields a list needs. */
export async function listAnalysesForUser({
  userId,
}: ListAnalysesForUserInput): Promise<AnalysisListItem[]> {
  const rows = await prisma.analysis.findMany({
    where: { userId },
    select: { id: true, data: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  });

  return rows.map(({ id, data, updatedAt }) => {
    // storeAnalyses wrote a plain object of this shape into the JSON column.
    const { repository, summary, detectedAreas } = data as unknown as Pick<
      AnalyzedGithubRepository,
      'repository' | 'summary' | 'detectedAreas'
    >;
    const areaTechnologies = detectedAreas.map(
      (area) => area.inferredTechnologies,
    );
    const primary = new Set<string>([
      ...areaTechnologies.map((technologies) => technologies.primary),
      ...summary.inferredStack,
    ]);
    const related = new Set<string>(
      areaTechnologies.flatMap((technologies) => technologies.related),
    );

    return {
      id,
      name: repository.name,
      description: repository.description,
      htmlUrl: repository.htmlUrl,
      language: repository.language,
      primaryTechnologies: [...primary],
      relatedTechnologies: [...related].filter((name) => !primary.has(name)),
      // Only storeAnalyses changes the row, so this is when it was last analyzed.
      analyzedAt: updatedAt,
    };
  });
}
