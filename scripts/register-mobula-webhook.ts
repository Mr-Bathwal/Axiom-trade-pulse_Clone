#!/usr/bin/env tsx
// =====================================================================================
// FILE: scripts/register-mobula-webhook.ts  -  ONE-OFF SCRIPT: REGISTER OUR PUBLIC WEBHOOK URL WITH
// MOBULA (a crypto data API)
// =====================================================================================
// KEYWORDS: webhook registration, ngrok (a tunnel that exposes localhost to the internet so a third
// party can POST to it), POST JSON, typed config interface, process.exit on failure.
// FLOW: Mobula detects on-chain swap events -> POSTs them to OUR /api/broadcast (through the ngrok
// tunnel) -> the route publishes a 'token.created' event to Pusher -> browsers update.
// SECURITY WARNING: the 'Please add: MOBULA_API_KEY=' hint prints a value containing a REAL-LOOKING
// Mobula API key, and the NGROK_URL constant hard-codes a temporary ngrok URL. Secrets belong ONLY
// in .env.local (git-ignored). Rotate that Mobula key if this repository was ever public. This
// comment does not repeat the value.
/**
 * Register Webhook with Mobula API
 * 
 * This script registers your ngrok webhook URL with Mobula
 * Run with: npx tsx scripts/register-mobula-webhook.ts
 */

// dotenv: load .env.local into process.env.
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
// Read the environment file.
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

// The API key comes from the environment (good)...
const MOBULA_API_KEY = process.env.MOBULA_API_KEY;
// ...but the ngrok URL is hard-coded and temporary: ngrok free tunnels get a NEW hostname each
// restart, so this constant goes stale.
const NGROK_URL = 'https://565529ba71a2.ngrok-free.app/api/broadcast';

// Mobula webhook registration endpoint
// Mobula's REST endpoint that creates a webhook subscription.
const MOBULA_WEBHOOK_ENDPOINT = 'https://api.mobula.io/indexing/stream/webhook';

// Shape of the registration payload we send.
interface WebhookConfig {
  name: string;
  chainIds: string[];
  events: string[];
  filters?: Record<string, unknown>;
  apiKey: string;
  url: string;
}

// registerWebhook: build the config, POST it, print the result.
async function registerWebhook() {
  console.log('🚀 Registering Webhook with Mobula API');
  console.log('=====================================\n');

  // Fail fast if the key is missing.
  if (!MOBULA_API_KEY) {
    console.error('❌ Error: MOBULA_API_KEY not found in .env.local');
    // SECURITY: this hint includes a real-looking key; use a placeholder instead.
    console.error('Please add: MOBULA_API_KEY=8512c155-07c4-449b-9184-db1bedfac1b7');
    process.exit(1);
  }

  console.log(`📍 Webhook URL: ${NGROK_URL}`);
  console.log(`🔑 API Key: ${MOBULA_API_KEY.substring(0, 8)}...`);
  console.log(`📡 Endpoint: ${MOBULA_WEBHOOK_ENDPOINT}\n`);

  // The payload: a name, the chain to watch ('solana:solana'), the event type ('swap' = a trade,
  // used as a proxy for 'new token activity'), optional filters, the key and the URL Mobula should
  // POST to.
  const webhookConfig: WebhookConfig = {
    name: 'Axiom Trade - New Token Alerts',
    chainIds: ['solana:solana'], // Focus on Solana chain
    events: ['swap'], // Listen for swap events (indicates new token activity)
    filters: {
      // You can add filters here based on Mobula's documentation
      // For example: minimum liquidity, minimum volume, etc.
    },
    apiKey: MOBULA_API_KEY,
    url: NGROK_URL,
  };

  try {
    console.log('📤 Sending registration request...\n');
    console.log('Payload:', JSON.stringify(webhookConfig, null, 2));
    console.log('');

    // POST the JSON to Mobula.
    const response = await fetch(MOBULA_WEBHOOK_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookConfig),
    });

    // Read the response body as text first (it may not be JSON), then try to JSON.parse it for
    // pretty printing.
    const responseText = await response.text();
    
    console.log(`📊 Response Status: ${response.status} ${response.statusText}\n`);

    // HTTP 2xx: success - print next steps (keep the dev server and ngrok running).
    if (response.ok) {
      console.log('✅ Webhook registered successfully!\n');
      
      try {
        const data = JSON.parse(responseText);
        console.log('Response:', JSON.stringify(data, null, 2));
      } catch {
        console.log('Response:', responseText);
      }

      console.log('\n🎉 Success! Your webhook is now active.');
      console.log('\n📝 Next steps:');
      console.log('  1. Keep your Next.js dev server running (port 3002)');
      console.log('  2. Keep ngrok running');
      console.log('  3. Open http://localhost:3002/pulse');
      console.log('  4. Watch for new tokens to appear automatically!');
      console.log('\n🔍 Monitor webhooks at: http://127.0.0.1:4040 (ngrok UI)');
    // Non-2xx: print the error and troubleshooting tips, exit 1.
    } else {
      console.error('❌ Failed to register webhook\n');
      console.error('Response:', responseText);
      
      console.log('\n💡 Troubleshooting:');
      console.log('  - Verify your Mobula API key is correct');
      console.log('  - Check that ngrok is still running');
      console.log('  - Ensure the webhook URL is accessible');
      console.log('  - Review Mobula API documentation for required fields');
      
      process.exit(1);
    }
  // Network error branch.
  } catch (error) {
    console.error('❌ Error registering webhook:', error);
    console.log('\n💡 Make sure:');
    console.log('  1. You have internet connectivity');
    console.log('  2. ngrok is running and forwarding to localhost:3002');
    console.log('  3. Your Mobula API key is valid');
    process.exit(1);
  }
}

// Run it; any uncaught rejection is logged and exits with 1.
// Run the registration
registerWebhook().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
