// =====================================================================================
// FILE: store/index.ts  -  THE REDUX STORE
// =====================================================================================
// KEYWORDS: configureStore, reducer map (one slice: tokens), middleware, serializableCheck,
// RootState / AppDispatch
//           types inferred from the store.
// configureStore: Redux Toolkit's store factory (adds sensible default middleware and Redux
// DevTools).
import { configureStore } from '@reduxjs/toolkit';
// The slice's reducer.
import tokensReducer from './tokensSlice';

// Create the single store for the app. It is provided to React in components/providers.tsx.
// CROSS-Q: WHY a store at all next to React Query? Redux holds the SHARED CLIENT copy that three
// writers mutate (REST sync, the 3 s price ticker, WebSocket additions) and that favourites live
// on; React Query alone caches server responses but is not meant for client-side edits.
export const store = configureStore({
  // State shape: { tokens: <tokensSlice state> }.
  reducer: {
    // State shape: { tokens: TokensState }. Each key here becomes `state.<key>` for selectors
    // (`state.tokens.tokens`).
    tokens: tokensReducer,
  },
  // Customise the default middleware.
  middleware: (getDefaultMiddleware) =>
    // getDefaultMiddleware gives RTK's defaults (thunk, immutability and serialisability checks).
    getDefaultMiddleware({
      // Turn the serialisable-value check off (it warns if non-plain objects are stored).
      // WHY serializableCheck: false (cross-Q): RTK's dev-time check warns about non-serialisable
      // values in state/actions (functions, Dates...). It is switched off here to avoid noisy
      // warnings; the state itself holds only plain JSON data, so keeping the check ON would also
      // work.
      serializableCheck: false,
    }),
});

// RootState: the type of the whole state, inferred from the store (used with useSelector).
// RootState = the type of the whole state, inferred from the store (so it can never drift from the
// reducers).
export type RootState = ReturnType<typeof store.getState>;
// AppDispatch: the type of dispatch, inferred from the store.
// AppDispatch = the dispatch type incl. middleware (thunks); use it to type useDispatch.
export type AppDispatch = typeof store.dispatch;
