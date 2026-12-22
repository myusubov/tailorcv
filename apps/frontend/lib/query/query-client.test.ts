import { QueryObserver, type QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@heroui/react', () => ({
  toast: { success: vi.fn(), danger: vi.fn() },
}));

import { makeQueryClient } from './query-client';

/** Puts a resume name on screen: the first answer now, the second on a refetch. */
async function showResumeName({
  client,
  answers,
}: {
  client: QueryClient;
  answers: [string, string];
}) {
  const queryFn = vi
    .fn()
    .mockResolvedValueOnce(answers[0])
    .mockResolvedValueOnce(answers[1]);

  new QueryObserver(client, { queryKey: ['resumes'], queryFn }).subscribe(
    () => {},
  );
  await vi.waitFor(() =>
    expect(client.getQueryData(['resumes'])).toBe(answers[0]),
  );
}

describe('meta.invalidates', () => {
  it('refetches the listed queries after the mutation succeeds', async () => {
    const client = makeQueryClient();
    await showResumeName({ client, answers: ['Old name', 'New name'] });

    const rename = client.getMutationCache().build(client, {
      mutationFn: async () => 'saved',
      meta: { invalidates: [['resumes']] },
    });
    await rename.execute(undefined);

    expect(client.getQueryData(['resumes'])).toBe('New name');
  });

  // TODO(human): refetches the listed queries after the mutation fails
});

describe('mutation errors', () => {
  it.todo('shows no toast when meta.errorToast is false');
  it.todo('redirects to login without a toast on UNAUTHORIZED');
});
