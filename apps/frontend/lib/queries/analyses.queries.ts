import { queryOptions } from '@tanstack/react-query';

import { apiGet } from '@/lib/api/browser';
import { unwrap } from '@/lib/api/result';
import type { ListAnalysesOutput } from '@/lib/types/analyses';

export const analysisQueries = {
  all: () => ['analyses'] as const,
  list: () =>
    queryOptions({
      queryKey: [...analysisQueries.all(), 'list'],
      queryFn: ({ signal }) =>
        unwrap(apiGet<ListAnalysesOutput>('/api/analyses', { signal })),
      // Generating a resume can add an analysis without a mutation here.
      staleTime: 60_000,
    }),
};
