#!/bin/bash
# FILE: scripts/register-webhook.sh - THE BASH/curl VERSION of register-mobula-webhook.ts: POST a
# webhook registration to Mobula.
# KEYWORDS: shell variables, `${VAR:0:8}` substring (prints only the first 8 chars of the key), curl
# -X POST with a JSON body, piping to jq for pretty printing, `|| echo ""` so a failing jq does not
# abort.
# SECURITY WARNING: the Mobula API key and a temporary ngrok URL are HARD-CODED on the next lines. A
# committed key is a leaked key - rotate it in the Mobula dashboard, load it from the environment
# instead (e.g. MOBULA_API_KEY=... in .env.local, then `source`/export it), and remove it from git
# history if the repo was ever public. This comment intentionally does not repeat the value.
# Register Mobula Webhook using curl
# Based on Mobula documentation

# API key assigned to a shell variable (SECRET IN SOURCE - see the warning above).
MOBULA_API_KEY="8512c155-07c4-449b-9184-db1bedfac1b7"
# Public URL of our /api/broadcast route through an ngrok tunnel (ngrok URLs change on every
# restart, so this goes stale).
WEBHOOK_URL="https://565529ba71a2.ngrok-free.app/api/broadcast"

# Banner output.
echo "🚀 Registering Webhook with Mobula API"
echo "======================================"
echo ""
echo "📍 Webhook URL: $WEBHOOK_URL"
# Print only the first 8 characters of the key (`${VAR:offset:length}`), a common way to log a
# secret without exposing it.
echo "🔑 API Key: ${MOBULA_API_KEY:0:8}..."
echo ""

# Register the webhook.
# Register webhook
echo "📤 Sending registration request..."
echo ""

# curl -X POST sends the registration to Mobula's indexing-stream webhook endpoint.
curl -X POST 'https://api.mobula.io/indexing/stream/webhook' \
  # Header: the body is JSON.
  -H 'Content-Type: application/json' \
  # -d: the JSON body (double-quoted so $VARIABLES expand; inner quotes are escaped with a
  # backslash): a name, the chain ('solana:solana'), the event ('swap'), the key and the URL Mobula
  # will POST to.
  -d "{
    \"name\": \"Axiom Trade - New Token Alerts\",
    \"chainIds\": [\"solana:solana\"],
    \"events\": [\"swap\"],
    \"apiKey\": \"$MOBULA_API_KEY\",
    \"url\": \"$WEBHOOK_URL\"
  # Pipe the response through jq for pretty printing; `|| echo ""` keeps the script going if jq is
  # missing or the body is not JSON.
  }" | jq '.' || echo ""

echo ""
echo ""
echo "✅ Registration attempt complete!"
echo ""
# Instructions for the operator.
echo "📝 Next steps:"
echo "  1. Check the response above for success/error"
echo "  2. If successful, your webhook is now active"
echo "  3. Keep Next.js server running (port 3002)"
echo "  4. Keep ngrok running"
echo "  5. Open http://localhost:3002/pulse"
echo "  6. Watch for new tokens!"
echo ""
echo "🔍 Monitor incoming webhooks: http://127.0.0.1:4040"
