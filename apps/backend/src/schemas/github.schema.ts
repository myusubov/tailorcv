import { z } from 'zod';

export const analyzeGithubReposRequestBodySchema = z.object({
  repos: z
    .array(
      z.object({
        id: z.number().int().positive(),
        fullName: z.string().min(1).max(255),
      }),
    )
    .min(1)
    .max(3)
    .refine((repos) => new Set(repos.map((repo) => repo.id)).size === repos.length, {
      message: 'Repositories must be unique',
    }),
  idempotencyKey: z.uuid(),
});

export type AnalyzeGithubReposRequestBody = z.infer<
  typeof analyzeGithubReposRequestBodySchema
>;
