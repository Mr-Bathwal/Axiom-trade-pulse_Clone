#!/usr/bin/env tsx
// =====================================================================================
// FILE: scripts/test-pusher.ts  -  A MANUAL SMOKE TEST FOR THE WEBSOCKET PIPELINE (env vars present
// -> GET /api/broadcast -> POST a test token)
// =====================================================================================
// KEYWORDS: a standalone Node script run with `tsx` (TypeScript executed directly), dotenv (loads
// .env.local), process.exit codes (1 = failure), fetch against the local dev server, checking the
// whole publish path (route -> Pusher).
// SECURITY WARNING (be ready to say this yourself): the 'Please add them to .env.local' hint block
// prints a hint that contains a REAL-LOOKING Pusher app id/key/secret as 'values to put in
// .env.local'. Credentials must never be committed to source control: if this repo is or was
// public, the Pusher SECRET and the Mobula key (see register-mobula-webhook.ts) should be ROTATED
// in their dashboards and the hint replaced with placeholders. This comment deliberately does not
// repeat the values.
// Shebang: lets the file be run directly with `tsx` (a TypeScript runner).
/**
 * Test Pusher WebSocket Connection and Broadcasting
 * 
 * This script tests the complete Pusher flow:
 * 1. Verifies Pusher credentials
 * 2. Broadcasts a test token via API
 * 3. Verifies the broadcast succeeds
 */

// dotenv reads KEY=VALUE pairs from a file into process.env; path joins the current working
// directory with .env.local.
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
// Load the local environment file (the same one Next.js reads) so the script sees the Pusher
// variables.
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

// Cosmetic banner.
console.log('🧪 Testing Pusher WebSocket Setup\n');
console.log('═'.repeat(60));

// STEP 1: make sure every variable the app needs is defined.
// Check environment variables
console.log('\n1️⃣ Checking Environment Variables...\n');

// Server-side (secret) vars used by /api/broadcast, and the NEXT_PUBLIC_ vars used by the browser
// hook.
const requiredEnvVars = [
  'PUSHER_APP_ID',
  'PUSHER_KEY',
  'PUSHER_SECRET',
  'PUSHER_CLUSTER',
  'NEXT_PUBLIC_PUSHER_KEY',
  'NEXT_PUBLIC_PUSHER_CLUSTER'
];

// Flag flipped to false if any variable is missing.
let allEnvVarsPresent = true;

// For each variable: print a tick (hiding any name containing SECRET) or mark it MISSING.
requiredEnvVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    console.log(`✅ ${varName}: ${varName.includes('SECRET') ? '***' : value}`);
  } else {
    console.log(`❌ ${varName}: MISSING`);
    allEnvVarsPresent = false;
  }
});

// Missing variables -> explain, then exit with code 1 (non-zero = failure for CI/scripts).
if (!allEnvVarsPresent) {
  console.error('\n❌ Some environment variables are missing!');
  console.log('\nPlease add them to .env.local:\n');
  // SECURITY: these hint lines contain real-looking credentials - replace with placeholders and
  // rotate the keys.
  console.log('NEXT_PUBLIC_PUSHER_KEY=2f57459f215265543a03');
  console.log('NEXT_PUBLIC_PUSHER_CLUSTER=ap2');
  console.log('PUSHER_APP_ID=2075655');
  console.log('PUSHER_KEY=2f57459f215265543a03');
  console.log('PUSHER_SECRET=d63521ea02be7278dce9');
  console.log('PUSHER_CLUSTER=ap2');
  process.exit(1);
}

// STEP 2: exercise the API route (needs the dev server running).
// Test API endpoint
console.log('\n2️⃣ Testing API Endpoints...\n');

// async function: it awaits network calls.
async function testAPI() {
  try {
    // Test GET endpoint
    console.log('Testing GET /api/broadcast...');
    // GET /api/broadcast = the health check route.
    const getResponse = await fetch('http://localhost:3002/api/broadcast');
    const getData = await getResponse.json();
    console.log('✅ GET Response:', getData);

    // Test token broadcast
    console.log('\n3️⃣ Broadcasting Test Token via POST...\n');
    
    // A sample token in the shape the webhook route accepts; `{ data: ... }` mirrors the provider
    // wrapper that the route unwraps (`body.data || body`).
    const testToken = {
      id: `test-${Date.now()}`,
      symbol: 'TEST',
      name: 'Test Token',
      price: 1.23,
      priceChange24h: 5.67,
      volume24h: 1000000,
      marketCap: 50000000,
      liquidity: 300000,
      holders: 1234,
      blockchain: 'solana',
      logo: 'https://via.placeholder.com/32',
      category: 'new'
    };

    console.log('Test token payload:', testToken);
    
    // POST it: the route maps it to a Token and publishes it with pusher.trigger to every connected
    // browser.
    const postResponse = await fetch('http://localhost:3002/api/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ data: testToken })
    });

    const postData = await postResponse.json();
    
    // success flag -> print next steps (open /pulse, watch the console for 'Connected to Pusher').
    if (postData.success) {
      console.log('\n✅ Token broadcasted successfully!');
      console.log('Response:', postData);
      console.log('\n🎉 All tests passed! Pusher WebSocket setup is working correctly.');
      console.log('\n📝 Next steps:');
      console.log('   1. Open http://localhost:3002/pulse in your browser');
      console.log('   2. Open the browser console (F12)');
      console.log('   3. You should see: ✅ Connected to Pusher - listening for new tokens...');
      console.log('   4. Run: npm run poller');
      console.log('   5. Watch for new tokens appearing in real-time!');
    // Failure -> print the response and exit 1.
    } else {
      console.error('\n❌ Failed to broadcast token:', postData);
      process.exit(1);
    }

  // Network failure (server not running) -> hint how to start it.
  } catch (error) {
    console.error('\n❌ API Test Failed:', error);
    console.log('\n💡 Make sure the Next.js dev server is running:');
    console.log('   npm run dev -- -p 3002');
    process.exit(1);
  }
}

// Kick off the async test (top-level call).
testAPI();
