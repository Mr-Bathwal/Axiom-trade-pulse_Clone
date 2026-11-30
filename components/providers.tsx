// =====================================================================================
// FILE: components/providers.tsx  -  REDUX + REACT QUERY PROVIDERS (wrapped around the whole app in
// layout.tsx)
// =====================================================================================
// KEYWORDS: Context providers, QueryClient, staleTime, refetchInterval (30 s), useState lazy
// initialiser (so the client is
//           created ONCE per component instance), Redux <Provider store=...>.
// WHY BOTH: the assignment asked for Redux Toolkit AND React Query. React Query owns fetching and
// caching (server state);
// Redux holds the shared client copy of the tokens plus favourites. COST: two sources of truth.
// 'use client': providers use context and state, so this is a Client Component.
'use client';

// React Query's client and provider.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// react-redux's Provider.
import { Provider } from 'react-redux';
// The Redux store.
import { store } from '@/store';
// ReactNode types `children`.
import { ReactNode, useState } from 'react';

// Providers wraps its children with both providers.
// CROSS-Q: WHY a separate Providers client component? The root layout is a SERVER component, and
// context providers need client-side React state; this thin wrapper marks the client boundary.
export function Providers({ children }: { children: ReactNode }) {
  // useState with a FUNCTION: the QueryClient is created only on the first render and then kept.
  // (Creating it in the render body would reset the cache on every render.)
  // WHY useState(() => new QueryClient()) and not a module-level constant (cross-Q): a module-level
  // client would be SHARED between users/requests during server rendering (cache leakage); creating
  // it once per component instance keeps each browser session isolated.
  const [queryClient] = useState(() => new QueryClient({
    // Default options for every query.
    defaultOptions: {
      queries: {
        // staleTime: data is considered fresh for 60 s, so React Query will not refetch it
        // needlessly on re-mount.
        // staleTime 60 s: cached data counts as fresh for a minute (no refetch on every mount).
        staleTime: 60 * 1000,
        // refetchInterval: poll in the background every 30 s (the REST half of the live data).
        // refetchInterval 30 s: background polling for every query by default (the REST half of
        // 'live'). Note: the trading table and pulse page also set the same interval explicitly.
        refetchInterval: 30 * 1000,
      },
    },
  }));

  // RENDER: provider order matters. Redux <Provider store={store}> is outermost and makes the store
  // available to useSelector and useDispatch. Inside it <QueryClientProvider client={queryClient}>
  // makes React Query available to useQuery. Everything in the app is rendered as `children` inside
  // both.
  return (
    // Provider ORDER: Redux outermost, React Query inside - order does not matter functionally
    // (they do not depend on each other); both just have to wrap every component that uses them.
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </Provider>
  );
}
