// =====================================================================================
// FILE: app/api/broadcast/route.ts  -  WEBHOOK RECEIVER THAT PUBLISHES TO THE WEBSOCKET CHANNEL
// (server side of the live feed)
// =====================================================================================
// KEYWORDS: webhook (an external service POSTs to us), Pusher SERVER SDK (uses the app SECRET,
// HTTPS trigger), channel
//           'pulse' + event 'token.created', payload mapping with fallbacks, error handling with a
// 500 + details,
//           environment variables (PUSHER_APP_ID / KEY / SECRET / CLUSTER).
// FLOW: POST /api/broadcast  ->  map the payload to a Token  ->  pusher.trigger('pulse',
// 'token.created', token)
//       ->  Pusher pushes it over WebSockets to every browser subscribed to 'pulse' (see hooks/use-
// pusher-updates.ts).
// NextResponse for JSON responses.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: Why a server route at all - why not publish from the browser?  A: publishing needs the Pusher
// SECRET; secrets must never reach the browser, so only the server (this Route Handler) holds it.
//  Q: How does a token get to every open tab?  A: webhook/POST -> this route ->
// pusher.trigger('pulse','token.created', token) -> Pusher fans it out over WebSockets ->
// usePusherTokenUpdates -> Redux.
//  Q: Is the endpoint protected?  A: NO. Anyone who knows the URL can POST a fake token to every
// connected client. A real deployment would verify the provider's webhook signature or a shared
// secret header.
//  Q: Why `body.data || body`?  A: providers wrap payloads differently; this accepts both shapes
// defensively.
//  Q: Why hard defaults (price 0, 'UNKNOWN')?  A: a malformed payload must not crash the feed; it
// degrades to a visible placeholder row.
// NextResponse builds JSON responses with a status code.
import { NextResponse } from 'next/server';
// The Pusher SERVER SDK (different from pusher-js in the browser).
import Pusher from 'pusher';

// Create the Pusher server client once at module load.
// Initialize Pusher server instance
// Credentials come from environment variables. `!` tells TypeScript they are defined.
// Module-level client: created once per server instance, not per request (cheap reuse of the HTTP
// agent).
const pusher = new Pusher({
  // Your Pusher app id.
  // NOTE: `!` (non-null assertion) trusts the env vars exist; if one is missing the first trigger()
  // throws and the catch below returns a 500.
  appId: process.env.PUSHER_APP_ID!,
  // The public key.
  key: process.env.PUSHER_KEY!,
  // The SECRET: used only here on the server to sign API calls. Never sent to the browser.
  secret: process.env.PUSHER_SECRET!,
  // The cluster (region).
  cluster: process.env.PUSHER_CLUSTER!,
  // useTLS: talk to Pusher over HTTPS.
  useTLS: true,
});

// GET: a simple health check, so you can open the URL in a browser and see the route is alive.
// GET = health check: lets you open /api/broadcast in a browser and confirm the route is deployed.
export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      message: 'Broadcast API is working! Use POST to receive webhooks.',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Broadcast GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed' },
      { status: 500 }
    );
  }
}

// POST: the webhook entry point.
// POST is the webhook entry point (the provider calls it when a new token appears).
export async function POST(request: Request) {
  // try/catch around the whole handler.
  try {
    // Parse the JSON body.
    const body = await request.json();
    // Log the raw payload for debugging.
    console.log('📨 Received webhook from Mobula:', JSON.stringify(body, null, 2));

    // The payload shape varies by provider, so accept either {data: {...}} or the object itself.
    // Extract token data from Mobula webhook payload
    // Mobula webhook structure may vary - adapt based on actual payload
    // tokenData is the inner object.
    const tokenData = body.data || body;
    
    // Map to the app's Token shape, with a fallback for every field.
    // Transform to your Token interface format
    const token = {
      // Prefer an id, then an address, then the current timestamp.
      id: tokenData.id || tokenData.address || String(Date.now()),
      // Symbol upper-cased.
      symbol: tokenData.symbol?.toUpperCase() || 'UNKNOWN',
      name: tokenData.name || 'New Token',
      // Numeric fields default to 0.
      price: tokenData.price || 0,
      priceChange24h: tokenData.priceChange24h || 0,
      volume24h: tokenData.volume24h || tokenData.volume || 0,
      marketCap: tokenData.marketCap || tokenData.market_cap || 0,
      // Estimate liquidity as 30% of volume when missing.
      liquidity: tokenData.liquidity || (tokenData.volume24h || 0) * 0.3,
      // holders is random when missing.
      // HONEST NOTE: holders is RANDOM when absent - demo data, not a real holder count.
      holders: tokenData.holders || Math.floor(Math.random() * 10000),
      // Chain from the payload or 'solana'.
      chain: tokenData.blockchain || tokenData.chain || 'solana',
      logo: tokenData.logo || tokenData.image || '',
      // Everything new goes to the 'New Pairs' lane.
      category: 'new' as const, // New tokens go to "New Pairs"
    };

    // Log what is about to be published.
    console.log('🚀 Broadcasting new token to Pusher:', token.symbol);

    // PUBLISH: trigger(channel, event, data) is an HTTPS call to Pusher, which then fans the event
    // out to all connected WebSocket clients.
    // Trigger Pusher event to all connected clients
    // await it so errors are caught below.
    // pusher.trigger is an HTTPS request signed with the secret; Pusher then pushes the message to
    // every subscribed WebSocket client. `await` so failures reach the catch.
    await pusher.trigger('pulse', 'token.created', token);

    // Respond 200 with a small confirmation.
    return NextResponse.json({
      success: true,
      message: 'Token broadcasted successfully',
      token: token.symbol,
      timestamp: new Date().toISOString()
    });
  // Anything failed (missing credentials, network, invalid JSON).
  // Any failure (missing credentials, Pusher error, invalid JSON) returns a 500 with a readable
  // reason - useful in the demo, but `details` can leak internals in production.
  } catch (error) {
    // Log it.
    console.error('❌ Broadcast POST error:', error);
    // Return 500 with a readable error and the details.
    return NextResponse.json(
      { success: false, error: 'Failed to broadcast', details: String(error) },
      { status: 500 }
    );
  }
}
