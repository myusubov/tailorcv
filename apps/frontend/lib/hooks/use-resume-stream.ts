'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { resumeQueries } from '@/lib/queries/resumes.queries';
import type { ResumeProgress } from '@/lib/types/resumes';

/**
 * Listens to a resume's generation until it is `READY` or `FAILED`, then has the
 * resume fetched again. Does not start again for the same id until remount.
 * `progress` is `undefined` or the last `GENERATING` message, maybe from an earlier
 * mount. `isDisconnected` means updates stopped and will not resume.
 */
export function useResumeStream(id: string) {
  const queryClient = useQueryClient();
  const [isDisconnected, setIsDisconnected] = useState(false);

  useEffect(() => {
    const source = new EventSource(
      `/api/resumes/${encodeURIComponent(id)}/stream`,
    );

    source.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as ResumeProgress;

      if (message.status === 'GENERATING') {
        queryClient.setQueryData(resumeQueries.progress(id).queryKey, message);
        return;
      }

      // The server leaves the stream open, and EventSource would reconnect.
      source.close();
      // The message has no resume content, so the resume must be fetched again.
      queryClient.invalidateQueries({
        queryKey: resumeQueries.detail(id).queryKey,
      });
    };

    source.onopen = () => setIsDisconnected(false);

    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) setIsDisconnected(true);
    };

    return () => {
      source.close();
      setIsDisconnected(false);
    };
  }, [id, queryClient]);

  const { data: progress } = useQuery(resumeQueries.progress(id));

  return { progress, isDisconnected };
}
