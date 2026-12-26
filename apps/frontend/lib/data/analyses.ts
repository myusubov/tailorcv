import 'server-only';

import { backendRequest } from '@/lib/api/backend';
import type { ListAnalysesOutput } from '@/lib/types/analyses';

export function listAnalyses() {
  return backendRequest<ListAnalysesOutput>('analyses');
}
