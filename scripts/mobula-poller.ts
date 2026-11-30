#!/usr/bin/env tsx
// =====================================================================================
// FILE: scripts/mobula-poller.ts  -  A STANDALONE NODE SCRIPT THAT PUBLISHES NEW TOKENS TO THE
// WEBSOCKET CHANNEL
// =====================================================================================
// (The name says 'mobula' because the first version used that API. It now polls DEXScreener, with
// CoinGecko as a fallback.)
// KEYWORDS: polling every 45 s (setInterval), Set<string> for DEDUPLICATION (seen ids), prime the
// set at startup so old
//           tokens are not re-broadcast, fallback data source, Pusher SERVER SDK
// trigger('pulse','token.created',...),
//           environment validation (process.exit(1)), graceful shutdown (SIGINT / SIGTERM), tsx to
// run TypeScript directly.
// RUN: `npm run poller`. FLOW: fetch pairs -> skip ids already seen -> map to the app's Token shape
// -> publish to Pusher
// -> Pusher pushes it over WebSockets to every browser on the Pulse page.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: What is this process and where does it run?  A: a long-running Node script (`npm run poller`,
// executed by tsx) that is NOT part of the Next.js server. It polls public APIs and PUBLISHES new
// tokens to Pusher, which pushes them to every open /pulse tab.
//  Q: Why polling and not webhooks?  A: free APIs (DEXScreener, CoinGecko) offer no push, so we
// poll; the webhook route (/api/broadcast) exists for providers that DO push (Mobula).
//  Q: How are duplicates avoided?  A: an in-memory Set of seen ids; the first batch is loaded
// silently at startup so we do not 'broadcast' tokens that already existed. LIMIT: the Set is lost
// on restart.
//  Q: What if the poll takes longer than the interval?  A: setInterval would start an overlapping
// run; a recursive setTimeout (schedule the next run after the previous finishes) would be safer.
//  Q: Naming oddity?  A: types and log text still say 'Mobula' from an earlier integration; the
// sources are now DEXScreener + CoinGecko.
/**
 * Free Token Discovery Poller
 * 
 * Polls FREE public APIs (DEXScreener, CoinGecko) for newly created tokens
 * and broadcasts them via Pusher for real-time updates
 * 
 * Run with: npm run poller
 */

// Pusher SERVER SDK: publishes events over HTTPS.
import Pusher from 'pusher';
// dotenv: loads .env.local into process.env (this script runs outside Next.js, so Next does not do
// it for us).
import dotenv from 'dotenv';
// path: build the .env.local path.
import path from 'path';

// Load the Pusher credentials.
// Load environment variables
// Read .env.local from the project root (the current working directory).
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

// Free public APIs, no key needed.
// Free public APIs - no authentication required!
// DEXScreener: aggregates DEX trading pairs, used as the primary source.
const DEXSCREENER_API = 'https://api.dexscreener.com/latest/dex';
// CoinGecko: the fallback source.
const COINGECKO_API = 'https://api.coingecko.com/api/v3';
// Poll every 45 seconds to respect free-tier rate limits.
// WHY 45 s (cross-Q): the free tiers are rate limited (CoinGecko especially); polling more often
// risks 429 responses.
const POLL_INTERVAL = 45000; // 45 seconds (to respect free tier rate limits)
// Chain to focus on.
const BLOCKCHAIN = 'solana'; // Focus on Solana chain

// Create the Pusher server client (it uses the SECRET to sign requests).
// Initialize Pusher
const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
});

// Track the ids already broadcast, so nothing is sent twice.
// Track seen token IDs to avoid duplicates
// A Set gives O(1) has/add. It lives in memory, so it resets when the script restarts (hence the
// priming step in initializeSeenTokens).
// In-memory only: a restart forgets which tokens were seen (the startup priming step re-seeds it).
const seenTokenIds = new Set<string>();

// The loose shape of an incoming token: every field is optional because different APIs name things
// differently.
interface MobulaToken {
  id?: string;
  address?: string;
  symbol?: string;
  name?: string;
  price?: number;
  priceChange24h?: number;
  volume?: number;
  volume24h?: number;
  marketCap?: number;
  market_cap?: number;
  liquidity?: number;
  holders?: number;
  blockchain?: string;
  logo?: string;
  image?: string;
  createdAt?: string;
}

// fetchNewlyCreatedTokens: get tokens from the primary source, falling back on failure.
// Fallback chain: DEXScreener first; if it fails or returns nothing, CoinGecko; if that fails too,
// an empty list (the loop then simply reports 'No new tokens').
async function fetchNewlyCreatedTokens(): Promise<MobulaToken[]> {
  // try/catch: any failure falls back to CoinGecko.
  try {
    // Method 1: Try DEXScreener first (100% free, no auth needed)
    console.log(`🔍 Fetching newly created ${BLOCKCHAIN} tokens from DEXScreener...`);
    
    // Use search endpoint for recently listed tokens
    // DEXScreener search endpoint.
    const url = `${DEXSCREENER_API}/search/?q=solana`;
    // A plain fetch with an Accept header and a browser-like User-Agent.
    const response = await fetch(url, {
      headers: { 
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0'
      }
    });

    // HTTP 200..299.
    if (response.ok) {
      // Parse JSON.
      const data = await response.json();
      // The list of trading pairs (or empty).
      const pairs = data.pairs || [];
      console.log(`✅ Fetched ${pairs.length} pairs from DEXScreener`);
      
      // If we got pairs...
      if (pairs.length > 0) {
        // Transform DEXScreener format to our format
        // Take the first 20 pairs and map each DEXScreener pair to the MobulaToken shape.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return pairs.slice(0, 20).map((pair: any) => ({
          // The pair address is the id (unique per pool).
          id: pair.pairAddress,
          // The base token's contract address.
          address: pair.baseToken?.address,
          symbol: pair.baseToken?.symbol,
          name: pair.baseToken?.name,
          // Price as a number.
          price: pair.priceUsd ? parseFloat(pair.priceUsd) : 0,
          // 24-hour change in percent.
          priceChange24h: pair.priceChange?.h24 || 0,
          // 24-hour volume.
          volume24h: pair.volume?.h24 || 0,
          // Liquidity in USD.
          liquidity: pair.liquidity?.usd || 0,
          // fdv = fully diluted valuation, used as the market cap.
          marketCap: pair.fdv || 0,
          blockchain: 'solana',
          // Token logo URL.
          logo: pair.info?.imageUrl,
          // When the pair was created.
          createdAt: pair.pairCreatedAt
        }));
      }
    }
    
    // Non-OK or empty: fall back to CoinGecko.
    // Reached when DEXScreener answered but with no pairs / a non-OK status.
    console.warn(`⚠️  DEXScreener returned ${response.status}, trying CoinGecko...`);
    // Return whatever the fallback returns.
    return await fetchFromCoinGecko();
  // Network error: also fall back.
  } catch (error) {
    console.error('❌ Error fetching from DEXScreener:', error);
    return await fetchFromCoinGecko();
  }
}

// fetchFromCoinGecko: the fallback source.
async function fetchFromCoinGecko(): Promise<MobulaToken[]> {
  try {
    // Method 2: CoinGecko fallback (also free, no auth needed)
    console.log('🔄 Fetching from CoinGecko (free API)...');
    
    // Top 20 by volume (these are NOT 'new' tokens, just active ones).
    const url = `${COINGECKO_API}/coins/markets?vs_currency=usd&order=volume_desc&per_page=20&page=1&sparkline=false&price_change_percentage=24h`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' }
    });
    
    // Non-OK: return nothing.
    if (!response.ok) {
      console.error(`❌ CoinGecko returned ${response.status}`);
      return [];
    }
    
    // Parse the JSON array.
    const data = await response.json();
    console.log(`✅ Fetched ${data.length} tokens from CoinGecko`);
    
    // Transform CoinGecko format to our format
    // Map CoinGecko's fields to the loose token shape.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return data.map((coin: any) => ({
      id: coin.id,
      address: coin.id,
      symbol: coin.symbol,
      name: coin.name,
      price: coin.current_price || 0,
      priceChange24h: coin.price_change_percentage_24h || 0,
      volume24h: coin.total_volume || 0,
      // Liquidity is estimated as 30% of volume.
      liquidity: (coin.total_volume || 0) * 0.3,
      marketCap: coin.market_cap || 0,
      // holders is random demo data.
      holders: Math.floor(Math.random() * 10000),
      // (The chain here is labelled 'ethereum', which is inconsistent with the rest of the file.)
      // HONEST NOTE: the CoinGecko fallback tags tokens 'ethereum', while the rest of the app (and
      // the DEXScreener path) is Solana - an inconsistency of the demo data.
      blockchain: 'ethereum',
      logo: coin.image,
      createdAt: new Date().toISOString()
    }));
  // Total failure: return an empty list so nothing is broadcast.
  } catch (error) {
    console.error('❌ CoinGecko also failed:', error);
    return [];
  }
}

// broadcastNewToken: publish ONE token to Pusher.
async function broadcastNewToken(token: MobulaToken) {
  try {
    // A stable id for the token.
    const tokenId = token.id || token.address || String(Date.now());
    
    // Map to the app's Token interface (the same shape the browser expects).
    // Transform to app Token format
    const formattedToken = {
      id: tokenId,
      symbol: token.symbol?.toUpperCase() || 'UNKNOWN',
      name: token.name || 'New Token',
      price: token.price || 0,
      priceChange24h: token.priceChange24h || 0,
      volume24h: token.volume24h || token.volume || 0,
      marketCap: token.marketCap || token.market_cap || 0,
      liquidity: token.liquidity || (token.volume24h || token.volume || 0) * 0.3,
      // holders is random (demo data), like the webhook route.
      holders: token.holders || Math.floor(Math.random() * 10000),
      chain: token.blockchain || BLOCKCHAIN,
      logo: token.logo || token.image || '',
      // Everything goes to the 'New Pairs' lane.
      category: 'new' as const,
    };

    console.log(`🚀 Broadcasting new token: ${formattedToken.symbol} (${formattedToken.name})`);
    
    // PUBLISH: pusher.trigger(channel, event, data). Pusher forwards it to every browser subscribed
    // to 'pulse', and the browser hook binds to 'token.created'.
    // Trigger Pusher event
    // await so errors are caught below.
    // Same event name and channel as /api/broadcast, so the browser hook cannot tell which
    // publisher sent it.
    await pusher.trigger('pulse', 'token.created', formattedToken);
    
    console.log(`✅ Broadcasted ${formattedToken.symbol} successfully`);
  // A failed broadcast is logged and the script keeps running.
  } catch (error) {
    console.error('❌ Error broadcasting token:', error);
  }
}

// pollAndBroadcast: one polling cycle.
async function pollAndBroadcast() {
  // Log text still says 'Mobula' (historical).
  console.log('\n🔄 Polling Mobula for new tokens...');
  
  // Fetch the current tokens.
  const tokens = await fetchNewlyCreatedTokens();
  
  // Count how many new ones were broadcast.
  let newTokenCount = 0;
  // Loop over the tokens.
  for (const token of tokens) {
    // Some sources use `id`, others `address`.
    const tokenId = token.id || token.address;
    
    // No id means we cannot de-duplicate, so skip.
    if (!tokenId) continue;
    
    // DEDUPLICATION: already seen? Skip it.
    // Check if we've already seen this token
    if (seenTokenIds.has(tokenId)) {
      continue;
    }
    
    // Mark as seen BEFORE broadcasting.
    // Mark as seen
    seenTokenIds.add(tokenId);
    // Count it.
    newTokenCount++;
    
    // Publish it.
    // Broadcast to clients
    // await: broadcast one at a time.
    await broadcastNewToken(token);
    
    // Wait 500 ms between broadcasts to avoid rate limits.
    // Small delay between broadcasts to avoid rate limits
    // A 500 ms pause between publishes spreads the load (Pusher also has per-second message
    // limits).
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Log a summary.
  if (newTokenCount > 0) {
    console.log(`📊 Broadcasted ${newTokenCount} new tokens`);
  } else {
    console.log('ℹ️  No new tokens found');
  }
}

// initializeSeenTokens: run once at startup.
async function initializeSeenTokens() {
  console.log('🏁 Initializing FREE token discovery poller...');
  console.log(`📡 Pusher cluster: ${process.env.PUSHER_CLUSTER}`);
  console.log(`⛓️  Blockchain: ${BLOCKCHAIN}`);
  console.log(`⏱️  Poll interval: ${POLL_INTERVAL / 1000}s`);
  console.log(`🌐 Data sources: DEXScreener (primary) + CoinGecko (fallback)\n`);
  
  // PRIME THE SET: fetch the current list and mark all of it as seen, so the first real cycle only
  // broadcasts genuinely NEW tokens.
  // Fetch initial batch to populate seen set (avoid broadcasting on startup)
  // Fetch.
  const initialTokens = await fetchNewlyCreatedTokens();
  // Loop.
  for (const token of initialTokens) {
    // Same id logic as above.
    const tokenId = token.id || token.address;
    // Add it.
    if (tokenId) {
      seenTokenIds.add(tokenId);
    }
  }
  
  // Log how many existing tokens were noted.
  console.log(`✅ Initialized with ${seenTokenIds.size} existing tokens\n`);
}

// main: the entry point.
async function main() {
  // VALIDATE the environment first.
  // Validate environment variables
  // Without the Pusher app id, key and secret nothing can be published.
  if (!process.env.PUSHER_APP_ID || !process.env.PUSHER_KEY || !process.env.PUSHER_SECRET) {
    console.error('❌ Missing Pusher credentials in .env.local');
    // Exit with a non-zero code so a process manager notices the failure.
    process.exit(1);
  }
  
  console.log('✅ Using 100% FREE public APIs (DEXScreener + CoinGecko)');
  console.log('💰 No API keys needed - completely free tier!');
  
  // Prime the seen set.
  await initializeSeenTokens();
  
  // Start polling
  console.log('🎬 Starting token poller... (Press Ctrl+C to stop)\n');
  
  // Run immediately
  // Run one cycle immediately.
  await pollAndBroadcast();
  
  // Then repeat every 45 seconds.
  // Then poll at interval
  // setInterval keeps the Node process alive and calls pollAndBroadcast on a timer.
  // setInterval: runs pollAndBroadcast every 45 s. Note it does not wait for the previous run to
  // finish.
  setInterval(pollAndBroadcast, POLL_INTERVAL);
}

// GRACEFUL SHUTDOWN: handle Ctrl+C (SIGINT).
// Handle graceful shutdown
// SIGINT = Ctrl+C, SIGTERM = a process manager asking us to stop: log and exit(0) cleanly.
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down token poller...');
  process.exit(0);
});

// Handle SIGTERM (what a process manager sends to stop the script).
process.on('SIGTERM', () => {
  console.log('\n\n👋 Shutting down token poller...');
  process.exit(0);
});

// Start the script. If main() throws, log it and exit with code 1.
main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
