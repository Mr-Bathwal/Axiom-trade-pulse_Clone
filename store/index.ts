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
export const store = configureStore({
  // State shape: { tokens: <tokensSlice state> }.
  reducer: {
    tokens: tokensReducer,
  },
  // Customise the default middleware.
  middleware: (getDefaultMiddleware) =>
    // getDefaultMiddleware gives RTK's defaults (thunk, immutability and serialisability checks).
    getDefaultMiddleware({
      // Turn the serialisable-value check off (it warns if non-plain objects are stored).
      serializableCheck: false,
    }),
});

// RootState: the type of the whole state, inferred from the store (used with useSelector).
export type RootState = ReturnType<typeof store.getState>;
// AppDispatch: the type of dispatch, inferred from the store.
export type AppDispatch = typeof store.dispatch;
