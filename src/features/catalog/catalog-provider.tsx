import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useStore } from 'zustand';
import { removeTemporaryImage } from '../../adapters/local-image';
import { createStudioSession } from '../../stores/studio-session';
import type { StudioSession } from '../../stores/studio-session';
import { CatalogError } from './catalog-data';

const StudioContext = createContext<ReturnType<typeof createStudioSession> | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [studio] = useState(() => createStudioSession(removeTemporaryImage));
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: {
    staleTime: 30_000,
    retry: (tries, error) => tries < 1 && error instanceof CatalogError && error.retryable,
  } } }));

  useEffect(() => () => studio.getState().dispose(), [studio]);

  return <QueryClientProvider client={client}>
    <StudioContext.Provider value={studio}>{children}</StudioContext.Provider>
  </QueryClientProvider>;
}

export function useStudio<T>(selector: (state: StudioSession) => T) {
  const store = useContext(StudioContext);
  if (!store) throw new Error('Studio session is unavailable');
  return useStore(store, selector);
}
