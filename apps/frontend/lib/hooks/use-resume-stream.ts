'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { resumeQueries } from '@/lib/queries/resumes.queries';
import type { ResumeStreamMessage } from '@/lib/types/resumes';

/**
 * Listens to a resume's generation until it is `READY` or `FAILED`, and does not
 * start again for the same id until remount. `progress` is `undefined` until the
 * first message. `isDisconnected` means updates stopped and will not resume.
 */
export function useResumeStream(id: string) {
  const queryClient = useQueryClient();
  const [isDisconnected, setIsDisconnected] = useState(false);

  useEffect(() => {
    const source = new EventSource(
      `/api/resumes/${encodeURIComponent(id)}/stream`,
    );

    source.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as ResumeStreamMessage;
      // A message with only a stage means the job is running, even if the
      // cache still holds FAILED from an earlier attempt.
      const status = message.status ?? 'GENERATING';

      queryClient.setQueryData(
        resumeQueries.progress(id).queryKey,
        (previous) => ({ stage: null, ...previous, ...message, status }),
      );

      // The server leaves the stream open, and EventSource would reconnect.
      if (status !== 'GENERATING') source.close();
    };

    source.onopen = () => setIsDisconnected(false);

    // A dropped connection also fires this, but the browser reconnects by itself.
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) setIsDisconnected(true);
    };

    return () => source.close();
  }, [id, queryClient]);

  const { data: progress } = useQuery(resumeQueries.progress(id));

  return { progress, isDisconnected };
}
