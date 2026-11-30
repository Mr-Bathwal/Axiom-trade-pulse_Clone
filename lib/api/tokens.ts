// =====================================================================================
// FILE: lib/api/tokens.ts  -  CLIENT-SIDE TOKEN FETCH + THE SIMULATED PRICE TICK
// =====================================================================================
// KEYWORDS: fetch from our OWN route handler (/api/tokens) to avoid CORS, graceful fallback to mock
// data, async/await with
//           try/catch, Math.random simulation, TypeScript return types.
// THE SIMULATION: simulatePriceUpdate nudges a price by a small random amount. The 3-second ticker
// in the table and Pulse pages
// dispatches it, so the UI feels live even when free market APIs are rate-limited. A real feed
// would replace it, but the
// Redux action (updateTokenPrice) would stay the same.
// The Token type.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: WHY call our own /api/tokens instead of CoinGecko directly?  A: CORS, rate limits and server-
// side caching - the route handler does the upstream call once and shares it.
//  Q: WHY a mock fallback?  A: the UI must always have something to show (demo reliability); a
// failed fetch degrades to five hard-coded tokens instead of an empty page.
//  Q: Does `next: { revalidate: 60 }` do anything here?  A: NO - it is a Next.js SERVER-side fetch
// extension; in the browser it is ignored. Real caching here comes from React Query (staleTime) and
// the route's own revalidate.
import { Token } from '@/store/tokensSlice';

/**
 * Client-side token fetching
 * Uses Next.js API routes to avoid CORS issues with CoinGecko
 */

// Fallback data used when the API call fails, so the UI never shows an empty table.
// Fallback mock data
// MOCK_TOKENS: five hard-coded Solana-ecosystem tokens used when the API route fails.
const MOCK_TOKENS: Token[] = [
  { id: '1', symbol: 'SOL', name: 'Solana', price: 144.32, priceChange24h: 5.23, volume24h: 2450000000, marketCap: 65000000000, liquidity: 1200000000, chain: 'solana', holders: 50000, category: 'migrated', logo: '' },
  { id: '2', symbol: 'BONK', name: 'Bonk', price: 0.000021, priceChange24h: -3.45, volume24h: 125000000, marketCap: 1500000000, liquidity: 45000000, chain: 'solana', holders: 35000, category: 'final-stretch', logo: '' },
  { id: '3', symbol: 'JUP', name: 'Jupiter', price: 0.8506, priceChange24h: 12.34, volume24h: 89000000, marketCap: 950000000, liquidity: 32000000, chain: 'solana', holders: 28000, category: 'migrated', logo: '' },
  { id: '4', symbol: 'WIF', name: 'dogwifhat', price: 2.41, priceChange24h: 8.92, volume24h: 178000000, marketCap: 2200000000, liquidity: 67000000, chain: 'solana', holders: 42000, category: 'new', logo: '' },
  { id: '5', symbol: 'PYTH', name: 'Pyth Network', price: 0.4069, priceChange24h: -1.23, volume24h: 45000000, marketCap: 580000000, liquidity: 23000000, chain: 'solana', holders: 18000, category: 'migrated', logo: '' },
];

// fetchTokens: the function React Query calls (queryFn).
// fetchTokens is the React Query `queryFn`: it must return a Promise of the data or THROW to signal
// failure - this one never throws (it falls back instead), so React Query never shows an error
// state.
export async function fetchTokens(): Promise<Token[]> {
  // A log line (the console shows when this runs).
  console.log('📡 fetchTokens called - using API route to avoid CORS');
  
  // try/catch: any failure falls through to the mock data below.
  try {
    // Call OUR Next.js route handler, not CoinGecko directly: no CORS problem and no API key in the
    // browser.
    // Call our Next.js API route (server-side, no CORS issues)
    // fetch with Next's caching hint.
    // Relative URL: same origin as the page.
    const response = await fetch('/api/tokens', {
      // HONEST NOTE: ignored in the browser (see the cross-question above).
      next: { revalidate: 60 } // Cache for 60 seconds
    });
    
    // response.ok is true for 2xx.
    // response.ok = status 200-299.
    if (response.ok) {
      // Parse the JSON array of tokens.
      const data = await response.json();
      console.log('✅ Fetched tokens from API:', data.length, 'tokens');
      // Return the real data.
      return data;
    // Non-2xx: warn and fall through.
    } else {
      console.warn(`⚠️ API returned ${response.status}, using fallback`);
    }
  // Network error: log and fall through.
  } catch (error) {
    console.error('❌ Error fetching tokens from API:', error);
  }
  
  // Fallback path.
  // Reached when the request failed or returned a non-2xx status.
  // Fallback to mock data
  console.log('⚠️ Using mock data fallback');
  // Return the mock tokens.
  return MOCK_TOKENS;
}

// simulatePriceUpdate: returns a new random price and 24-hour change for a token.
// simulatePriceUpdate: pure function returning NEW numbers (it does not mutate the token). Used by
// the 3-second client-side ticker.
export function simulatePriceUpdate(token: Token): { price: number; priceChange24h: number } {
  // A random number in [-0.01, +0.01): at most +/-1%.
  // Random price change in [-1%, +1%] (Math.random() - 0.5 gives -0.5..0.5, x 0.02).
  const priceChange = (Math.random() - 0.5) * 0.02;
  // New price = old price times (1 + change).
  const newPrice = token.price * (1 + priceChange);
  // Nudge the 24-hour percentage by up to +/-0.25 points.
  // 24h change also drifts by up to +/-0.25 percentage points per tick.
  const newPriceChange24h = token.priceChange24h + (Math.random() - 0.5) * 0.5;
  
  // Return both values (the caller dispatches updateTokenPrice with them).
  return { 
    price: newPrice, 
    priceChange24h: newPriceChange24h 
  };
}
