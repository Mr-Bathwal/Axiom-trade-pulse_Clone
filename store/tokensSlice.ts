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
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: WHY Redux Toolkit AND React Query?  A: the assignment asked for both. React Query owns
// FETCHING/caching (server state); Redux holds the shared client copy that the WebSocket and the
// ticker also write to. Cost: two sources of truth and a sync effect.
//  Q: Why can reducers 'mutate' state?  A: Immer. RTK wraps each reducer, records the changes on a
// draft and produces a new immutable object.
//  Q: Known limitation?  A: setTokens REPLACES the list, so favourites and WebSocket-added tokens
// are overwritten whenever the REST data changes; a real app would MERGE by id.
//  Q: Why is `updateTokenPrice` a linear search?  A: lists are tiny (a handful of tokens); a
// normalised {ids, entities} shape (createEntityAdapter) would be the scalable choice.
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

// The Token model used across the whole app (table, Pulse cards, WebSocket payloads).
// WHY an exported Token interface (cross-Q): one shared contract between the REST client, the
// table, the Pulse cards, the Redux store and the WebSocket payload.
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
  // category decides the Pulse lane (new / final-stretch / migrated); tokens without one only
  // appear in the main table.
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
    // HONEST NOTE: this REPLACES the whole array - favourites (isFavorite), simulated price ticks
    // and tokens added by the WebSocket are lost whenever the REST data changes. A merge-by-id
    // would preserve them.
    setTokens: (state, action: PayloadAction<Token[]>) => {
      // 'Mutating' the draft is allowed here because of Immer.
      state.tokens = action.payload;
    },
    // addNewToken: used when the WebSocket delivers a new token.
    // WHY check for duplicates (cross-Q): Pusher can redeliver an event (reconnect) and the
    // broadcast route can be hit twice; the id check keeps the list free of duplicate rows.
    addNewToken: (state, action: PayloadAction<Token>) => {
      // Check whether the id is already in the list, so a duplicate event cannot create a second
      // row.
      // Check if token already exists
      const exists = state.tokens.some((t) => t.id === action.payload.id);
      // Only add if it is new.
      if (!exists) {
        // Insert at the START of the array so the newest token appears first.
        // Add new token to the beginning of the list
        // unshift = insert at index 0 so the newest token shows first.
        state.tokens.unshift(action.payload);
      }
    },
    // updateTokenPrice: change one token's price and 24-hour change (used by the 3-second ticker).
    // WHY the payload carries id + price + change only (cross-Q): the ticker updates just those two
    // fields, so the action stays tiny and the reducer cannot accidentally change other fields.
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
// Action creators come FREE from createSlice: `setTokens(data)` returns { type: 'tokens/setTokens',
// payload: data }.
export const { setTokens, addNewToken, updateTokenPrice, toggleFavorite, setLoading, setError, setSelectedToken } = tokensSlice.actions;
// Export the reducer function for the store.
export default tokensSlice.reducer;
