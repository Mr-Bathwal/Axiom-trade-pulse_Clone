// =====================================================================================
// FILE: app/api/tokens/route.ts  -  THE REST LAYER ("REST API integration", CV keyword): a Next.js
// ROUTE HANDLER
// =====================================================================================
// KEYWORDS: Route Handler (app/api/.../route.ts exporting GET), server-side fetch to CoinGecko,
// `next: { revalidate: 30 }`
//           (30-second cache shared by all visitors), response mapping to the app's Token shape,
// graceful fallback to mock
//           data, NextResponse.json, no CORS and no API key in the browser.
// HONEST NOTES: the three Pulse lanes are assigned by LIST POSITION (thirds), the holders count is
// random, and a failure
// returns a few mock tokens instead of an error.
// NextResponse builds JSON responses in route handlers.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: WHY proxy CoinGecko through our own route?  A: CORS (the browser cannot always call it),
// hiding any future API key, and server-side caching (next.revalidate = 30 s) so many visitors cost
// ONE upstream call (CoinGecko's free tier is rate-limited).
//  Q: What happens when CoinGecko fails?  A: the catch block returns a mock list so the UI never
// breaks (and the client has its own fallback too).
//  Q: Which fields are real?  A: id/price/24h change/volume/market cap/logo come from CoinGecko;
// `holders` is random, `liquidity` reuses volume, `category` is assigned by position (demo rule)
// and `chain` is hard-coded 'solana'.
import { NextResponse } from 'next/server';

// Base URL of the public CoinGecko API (no key needed on the free tier).
const COINGECKO_API_BASE = 'https://api.coingecko.com/api/v3';

// The CoinGecko ids of the tokens to show (the 'universe' of the demo).
// WHY a fixed list of ids (cross-Q): the demo shows a curated 'Solana ecosystem' universe instead
// of the whole market.
const TOKEN_IDS = [
  'solana',
  'bonk',
  'jupiter-exchange-solana',
  'dogwifcoin',
  'pyth-network',
  'marinade-staked-sol',
  'orca',
  'serum',
  'raydium',
  'step-finance',
  'saber',
  'marinade',
  'cashio-dollar',
  'port-finance',
  'solend',
  'king-of-legends',
  'star-atlas',
  'bonfida',
  'medibloc',
  'samoyedcoin',
  'lux',
  'bash',
  'the-graph',
  'flux-token',
  'nodeai',
];

// GET handler: exporting a function named GET makes this file answer GET /api/tokens. It runs on
// the SERVER.
// App Router Route Handler: the exported function name IS the HTTP method.
export async function GET() {
  // try/catch so any failure returns the fallback list.
  try {
    // Build the CoinGecko /coins/markets URL: USD prices, our ids, ordered by market cap, 24h
    // change included.
    const url = `${COINGECKO_API_BASE}/coins/markets?vs_currency=usd&ids=${TOKEN_IDS.join(',')}&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`;
    
    // fetch runs on the server, so there is no CORS and any API key would stay private.
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
      // Next.js data-cache hint: reuse the answer for 30 seconds, so many visitors cost ONE
      // upstream call (and stay inside rate limits).
      // `next: { revalidate: 30 }` (Next.js extended fetch): cache the upstream response for 30 s -
      // a time-based ISR-style cache.
      next: { revalidate: 30 }, // Cache for 30 seconds
    });

    // Non-2xx from CoinGecko becomes an exception, which jumps to the catch block.
    if (!response.ok) {
      throw new Error(`CoinGecko API error: ${response.status}`);
    }

    // Parse the JSON array.
    const data = await response.json();

    // A minimal type for the fields we use from CoinGecko.
    // Minimal type for CoinGecko response we use here
    type CoinGeckoCoin = {
      id: string;
      symbol: string;
      name: string;
      current_price?: number;
      price_change_percentage_24h?: number;
      total_volume?: number;
      market_cap?: number;
      image?: string;
    };

    // Map CoinGecko's shape to our Token shape.
    // Transform to match our Token interface
    // Distribute tokens into three categories for the Pulse view
    // How many tokens came back.
    // Used to split the list into three equal lanes.
    const total = (data as CoinGeckoCoin[]).length;
    // map with the index: used to spread tokens over the three Pulse lanes.
    const tokens = (data as CoinGeckoCoin[]).map((coin, index) => {
      // Default lane: 'migrated'.
      let category: 'new' | 'final-stretch' | 'migrated' = 'migrated';
      // The first third become 'new'...
      if (index < Math.floor(total / 3)) category = 'new';
      // ...the second third 'final-stretch'. (This is a demo rule based on position, not real token
      // state.)
      else if (index < Math.floor((2 * total) / 3)) category = 'final-stretch';

      // Build the Token object.
      return {
        // id is the position as text.
        // HONEST NOTE: id is just the POSITION in the list (1, 2, 3 ...), so it is only stable
        // while the order is stable.
        id: String(index + 1),
        // symbol upper-cased; `?.` and `??` guard against missing fields.
        symbol: coin.symbol?.toUpperCase() ?? '',
        name: coin.name ?? '',
        // current_price in USD (0 if missing).
        price: coin.current_price ?? 0,
        // 24-hour percentage change.
        priceChange24h: coin.price_change_percentage_24h ?? 0,
        // Trading volume.
        volume24h: coin.total_volume ?? 0,
        // Market capitalisation.
        marketCap: coin.market_cap ?? 0,
        // liquidity reuses volume (a simplification).
        liquidity: coin.total_volume ?? 0,
        // holders is RANDOM demo data.
        holders: Math.floor(Math.random() * 100000), // Mock data
        // Everything is labelled the 'solana' chain.
        chain: 'solana',
        // Token image URL.
        logo: coin.image ?? '',
        category,
      };
    });

    // Return the mapped list as JSON (status 200).
    return NextResponse.json(tokens);
  // Any error (network blocked, rate limit, bad JSON).
  } catch (error) {
    // Log it on the server.
    console.error('Error fetching from CoinGecko:', error);
    
    // FALLBACK: return a few hard-coded tokens so the UI still works. (The response is NOT marked
    // as mock data.)
    // Return mock data on error
    const mockTokens = [
      { id: '1', symbol: 'SOL', name: 'Solana', price: 166.88, priceChange24h: 2.11, volume24h: 5430000000, marketCap: 92090000000, liquidity: 1630000000, holders: 50000, chain: 'solana', logo: 'https://assets.coingecko.com/coins/images/4128/small/solana.png', category: 'migrated' },
      { id: '2', symbol: 'JUP', name: 'Jupiter', price: 0.3582, priceChange24h: 0.33, volume24h: 36190000, marketCap: 1140000000, liquidity: 10860000, holders: 30000, chain: 'solana', logo: 'https://assets.coingecko.com/coins/images/10365/small/jupiter.png', category: 'final-stretch' },
      { id: '3', symbol: 'BONK', name: 'Bonk', price: 0.000013, priceChange24h: 1.33, volume24h: 136260000, marketCap: 1090000000, liquidity: 40730000, holders: 25000, chain: 'solana', logo: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg', category: 'new' },
    ];

    // Return the mock list.
    return NextResponse.json(mockTokens);
  }
}
