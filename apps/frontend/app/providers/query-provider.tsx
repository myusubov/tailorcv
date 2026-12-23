'use client';

import { useAuth } from '@clerk/nextjs';
import {
  isServer,
  QueryClientProvider,
  type QueryClient,
} from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import * as React from 'react';

import { makeQueryClient } from '@/lib/query/query-client';

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
  if (isServer) {
    // Server: always make a new query client
    return makeQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

/** Signing out does not reload the page, so the next user would see cached data. */
function useClearCacheOnUserChange(queryClient: QueryClient) {
  const { isLoaded, userId } = useAuth();
  const lastUserId = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!isLoaded) return;
    if (lastUserId.current && lastUserId.current !== userId) {
      queryClient.clear();
    }
    lastUserId.current = userId ?? null;
  }, [isLoaded, userId, queryClient]);
}

/** Provides the app's query client and empties it when the signed-in user changes. */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  useClearCacheOnUserChange(queryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="top-right" />
    </QueryClientProvider>
  );
}
