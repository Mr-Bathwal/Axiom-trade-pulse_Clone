// =====================================================================================
// FILE: store/tokensSlice.ts  -  THE REDUX TOOLKIT SLICE (all token state + the actions that change
// it)
// =====================================================================================
// KEYWORDS: Redux Toolkit createSlice, reducers, actions, IMMER (write "mutating" code, get
// immutable updates),
//           PayloadAction<T>, initial state, TypeScript interfaces, optional fields (?), string-
// literal unions.
// THE ACTIONS: setTokens (replace the whole list; used after a REST fetch), addNewToken (insert at
// the top, ignore a
// duplicate id; used by the WebSocket), updateTokenPrice (change one token's price; used by the
// 3-second ticker),
// toggleFavorite, setLoading, setError, setSelectedToken.
// KNOWN LIMIT: setTokens REPLACES the list, so a token that arrived over the WebSocket can
// disappear at the next 30-second
// REST refetch. A fix is to merge by id.
// createSlice builds a reducer plus action creators from one object; PayloadAction types an
// action's payload.
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// The Token model used across the whole app (table, Pulse cards, WebSocket payloads).
export interface Token {
  // String id (symbol-independent).
  id: string;
  symbol: string;
  name: string;
  // Latest price in USD.
  price: number;
  // 24-hour change in percent.
  priceChange24h: number;
  volume24h: number;
  marketCap: number;
  // Liquidity in USD.
  liquidity: number;
  // `?` = optional field.
  holders?: number;
  logo?: string;
  chain: string;
  // Which Pulse lane the token belongs in: a string-literal union.
  category?: 'new' | 'final-stretch' | 'migrated';
  // UI-only flag toggled by the heart button.
  isFavorite?: boolean;
}

// The shape of the whole slice state.
interface TokensState {
  // The list of tokens.
  tokens: Token[];
  // A loading flag.
  loading: boolean;
  // An error message or null.
  error: string | null;
  // The token chosen for the detail view, or null.
  selectedToken: Token | null;
}

// The starting state: an empty list, not loading, no error, nothing selected.
const initialState: TokensState = {
  tokens: [],
  loading: false,
  error: null,
  selectedToken: null,
};

// createSlice: `name` prefixes the action types ('tokens/setTokens'), `initialState` is the start,
// and `reducers` is a set of case reducers.
const tokensSlice = createSlice({
  name: 'tokens',
  initialState,
  // Each reducer receives (state, action). Thanks to IMMER you can write `state.x = y`: RTK records
  // the changes and produces a NEW immutable state.
  reducers: {
    // setTokens: replace the entire list (used after the REST fetch).
    setTokens: (state, action: PayloadAction<Token[]>) => {
      // 'Mutating' the draft is allowed here because of Immer.
      state.tokens = action.payload;
    },
    // addNewToken: used when the WebSocket delivers a new token.
    addNewToken: (state, action: PayloadAction<Token>) => {
      // Check whether the id is already in the list, so a duplicate event cannot create a second
      // row.
      // Check if token already exists
      const exists = state.tokens.some((t) => t.id === action.payload.id);
      // Only add if it is new.
      if (!exists) {
        // Insert at the START of the array so the newest token appears first.
        // Add new token to the beginning of the list
        state.tokens.unshift(action.payload);
      }
    },
    // updateTokenPrice: change one token's price and 24-hour change (used by the 3-second ticker).
    updateTokenPrice: (state, action: PayloadAction<{ id: string; price: number; priceChange24h: number }>) => {
      // Find the token by id (a linear search).
      const token = state.tokens.find((t) => t.id === action.payload.id);
      // It may no longer exist.
      if (token) {
        // Update the price.
        token.price = action.payload.price;
        // Update the percentage change.
        token.priceChange24h = action.payload.priceChange24h;
      }
    },
    // toggleFavorite: flip the heart on one token.
    toggleFavorite: (state, action: PayloadAction<string>) => {
      // Find it.
      const token = state.tokens.find((t) => t.id === action.payload);
      if (token) {
        // Flip the boolean.
        token.isFavorite = !token.isFavorite;
      }
    },
    // setLoading: update the loading flag.
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    // setError: store an error message (or null to clear).
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    // setSelectedToken: choose a token for a detail view.
    setSelectedToken: (state, action: PayloadAction<Token | null>) => {
      state.selectedToken = action.payload;
    },
  },
});

// RTK generates an action creator for every reducer; export them so components can
// dispatch(setTokens(...)).
export const { setTokens, addNewToken, updateTokenPrice, toggleFavorite, setLoading, setError, setSelectedToken } = tokensSlice.actions;
// Export the reducer function for the store.
export default tokensSlice.reducer;
