// =====================================================================================
// FILE: hooks/use-pusher-updates.ts  -  THE WEBSOCKET LIVE FEED ("WebSocket-driven live market
// feeds", CV keyword)
// =====================================================================================
// WHAT IT IS: a custom hook that connects the browser to Pusher Channels (a MANAGED WEBSOCKET
// service), subscribes to
// the 'pulse' channel and, for every 'token.created' event, dispatches addNewToken into the Redux
// store.
// KEYWORDS: WebSocket (ws / wss), Pusher Channels (channel + event), SINGLETON connection shared by
// all components,
//           SUBSCRIBER COUNT (reference counting), 100 ms grace period (React StrictMode / hot
// reload),
//           activityTimeout (ping after silence), pongTimeout (dead-connection detection),
// unavailableTimeout,
//           connection state machine (connecting, connected, unavailable, failed, disconnected),
// bind / unbind,
//           cleanup in useEffect, `isActive` flag, useRef for the latest handler, Redux dispatch.
// WHAT IS REAL: this WebSocket carries NEW-TOKEN events (published by a webhook route and a poller
// script).
//               The 3-second price ticks elsewhere in the app are simulated on the client.
// WHERE IT RUNS: it is mounted on the Pulse page (app/pulse/page.tsx), not on the main table page.
// 'use client': hooks and WebSocket access need the browser.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: WHY Pusher and not a raw WebSocket / Socket.IO / SSE?  A: Pusher is a MANAGED WebSocket
// service: reconnection, heartbeats, fan-out and scaling are handled for us; the Next.js app
// (serverless-style) does not have to keep a socket server alive. Trade-off: vendor dependency +
// cost, and a fixed event vocabulary.
//  Q: WHY a module-level singleton?  A: one browser tab = ONE WebSocket, however many components
// subscribe. Creating a connection per component would open N sockets and N subscriptions.
//  Q: WHY a subscriber counter and a 100 ms delay before disconnecting?  A: React StrictMode / hot
// reload unmount-then-remount a component instantly; without the grace period we would tear down
// and rebuild the socket on every remount.
//  Q: Is the Pusher key a secret?  A: No - the KEY and cluster are public by design; only the
// SECRET (used server-side in /api/broadcast) must stay private.
//  Q: Where do events come from?  A: the server triggers 'token.created' on channel 'pulse' (POST
// /api/broadcast, the Pusher webhook, or scripts/mobula-poller.ts). If nothing publishes, nothing
// arrives.
'use client';

// React hooks: useEffect (setup and cleanup) and useRef (keeps a value without re-rendering).
import { useEffect, useRef } from 'react';
// useDispatch: gives a function to send actions to the Redux store.
import { useDispatch } from 'react-redux';
// pusher-js: Pusher's browser SDK. It manages the WebSocket, reconnection and heartbeats for us.
// WHY pusher-js on the client (cross-Q): it wraps the raw WebSocket with automatic reconnection
// (exponential backoff), heartbeats, and channel subscriptions, so none of that is hand-written
// here.
import Pusher from 'pusher-js';
// addNewToken: the Redux action that inserts a token at the top of the list (ignores duplicates).
import { addNewToken } from '@/store/tokensSlice';
// The Token type.
import { Token } from '@/store/tokensSlice';

// Log every Pusher message to the console in development only (useful for debugging).
// Enable Pusher logging in development
// `typeof window !== 'undefined'` guards against running on the server, where there is no window.
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  Pusher.logToConsole = true;
}

// SINGLETON STATE lives at MODULE level (outside React), so it is shared by every component that
// uses the hook.
// WHY module scope and not useRef/useState (cross-Q): React state is per component instance; the
// connection must outlive any single component and be shared by all of them.
// Singleton Pusher instance - shared across all mounts
// The one Pusher client (WebSocket connection) for the whole app, or null before the first use.
let pusherInstance: Pusher | null = null;
// The one subscription to the 'pulse' channel. ReturnType<Pusher['subscribe']> is the channel type.
let channelInstance: ReturnType<Pusher['subscribe']> | null = null;
// SUBSCRIBER COUNT: how many mounted components currently use the feed. The connection is closed
// only when this reaches zero.
let subscriberCount = 0;
// Makes sure the connection-state logging handlers are attached only once.
let connectionHandlersBound = false;

// usePusherTokenUpdates: call it once in a page component to receive live tokens.
export function usePusherTokenUpdates() {
  // dispatch sends actions to Redux.
  const dispatch = useDispatch();
  // A ref holding THIS component's handler, so the cleanup can unbind exactly the same function.
  const handlerRef = useRef<((newToken: Token) => void) | null>(null);

  // The effect: set up the connection on mount and tear it down on unmount.
  useEffect(() => {
    // `isActive` guards against handling an event after this component has unmounted.
    let isActive = true;

    // Credentials: the Pusher KEY and CLUSTER are PUBLIC identifiers by design (the secret is only
    // ever used on the server).
    // Get Pusher credentials with fallback
    // Use the environment variable, with a built-in fallback so the demo works without
    // configuration.
    const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY || '2f57459f215265543a03';
    // The cluster is the region of Pusher's servers (ap2 = Asia Pacific, Mumbai).
    const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || 'ap2';

    // NOTE: logging the key is harmless (it is public) but noisy; it is useful while debugging the
    // demo.
    console.log('🔑 Pusher credentials:', { key: pusherKey, cluster: pusherCluster });

    // Create the client only if it does not exist yet (SINGLETON).
    // Initialize Pusher singleton once
    // Idempotent init: calling the hook from many components still creates ONE client.
    if (!pusherInstance) {
      // new Pusher(key, options): this OPENS the WebSocket connection.
      pusherInstance = new Pusher(pusherKey, {
        cluster: pusherCluster,
        // forceTLS: always use wss:// (encrypted), never plain ws://.
        forceTLS: true,
        // enabledTransports: allow only WebSocket (ws and wss).
        enabledTransports: ['ws', 'wss'],
        // disabledTransports: never fall back to the older HTTP-based transports (SockJS, long
        // polling, streaming).
        disabledTransports: ['sockjs', 'xhr_polling', 'xhr_streaming'],
        // Stability settings. HEARTBEAT = a ping/pong so a dead connection is noticed.
        // Add these important options for better connection stability
        // activityTimeout: if no message arrives for 120 s, the client sends a ping.
        activityTimeout: 120000, // 2 minutes
        // pongTimeout: if the pong does not arrive within 30 s, the connection is treated as dead
        // and Pusher reconnects.
        pongTimeout: 30000, // 30 seconds
        // unavailableTimeout: if the connection cannot be (re)established for 10 s, the state
        // becomes 'unavailable'.
        unavailableTimeout: 10000, // 10 seconds
      });

      // Attach the connection-state listeners only once.
      // Bind connection handlers only once
      if (!connectionHandlersBound) {
        // 'connected': the WebSocket handshake finished.
        pusherInstance.connection.bind('connected', () => {
          console.log('✅ Connected to Pusher - listening for new tokens...');
        });

        // 'connecting': a (re)connection attempt is in progress.
        pusherInstance.connection.bind('connecting', () => {
          console.log('🔄 Connecting to Pusher...');
        });

        // 'disconnected': the connection closed.
        pusherInstance.connection.bind('disconnected', () => {
          console.log('⚠️ Disconnected from Pusher');
        });

        // 'unavailable': it could not connect for a while (usually network trouble); Pusher keeps
        // retrying.
        pusherInstance.connection.bind('unavailable', () => {
          console.log('⚠️ Pusher connection unavailable');
        });

        // 'failed': this browser does not support the required transport.
        pusherInstance.connection.bind('failed', () => {
          console.error('❌ Pusher connection failed');
        });

        // 'error': a connection error object.
        pusherInstance.connection.bind('error', (err: Error) => {
          console.error('❌ Pusher error:', err);
        });

        // 'state_change': fires for EVERY transition, giving previous and current state (the
        // connection STATE MACHINE).
        pusherInstance.connection.bind('state_change', (states: { previous: string; current: string }) => {
          console.log(`🔄 Pusher state: ${states.previous} → ${states.current}`);
        });

        // Remember the handlers are attached.
        connectionHandlersBound = true;
      }
    }

    // A new component is using the feed: add one to the count.
    subscriberCount++;
    console.log(`📊 Subscriber count: ${subscriberCount}`);

    // Subscribe to the channel only once and reuse it for every component.
    // Subscribe to channel once (reuse existing subscription)
    if (!channelInstance) {
      console.log('📡 Subscribing to "pulse" channel...');
      // subscribe('pulse'): join the PUBLIC channel named 'pulse'. Public channels need no auth
      // endpoint.
      // WHY a PUBLIC channel (cross-Q): the feed is the same for every viewer and carries no
      // private data, so no auth endpoint is needed. A private-/presence- channel would require an
      // /api/pusher/auth route that signs each subscription.
      channelInstance = pusherInstance.subscribe('pulse');
      
      // Add channel-specific event handlers
      // Channel-level event: Pusher confirms the subscription.
      channelInstance.bind('pusher:subscription_succeeded', () => {
        console.log('✅ Successfully subscribed to "pulse" channel');
      });

      // Channel-level event: the subscription failed.
      channelInstance.bind('pusher:subscription_error', (err: Error) => {
        console.error('❌ Failed to subscribe to "pulse" channel:', err);
      });
    }

    // THIS component's handler for new tokens.
    // Create token handler for this component
    // A new token arrived (payload typed as Token).
    const handleNewToken = (newToken: Token) => {
      // If the component has unmounted, ignore the event.
      if (!isActive) return; // Don't process if unmounted
      
      console.log('🆕 New token received via Pusher:', newToken.symbol, newToken.name);
      // Put the token into the Redux store: it appears at the top of the New Pairs list.
      dispatch(addNewToken(newToken));
      
      // Optional browser notification.
      // Optional: show a toast notification
      // Check the Notifications API exists.
      if (typeof window !== 'undefined' && 'Notification' in window) {
        // Only if the user has already granted permission.
        if (Notification.permission === 'granted') {
          // Show a system notification.
          new Notification('🚀 New Token Listed!', {
            body: `${newToken.symbol} - ${newToken.name}`,
            icon: newToken.logo || '/favicon.ico',
          });
        }
      }
    };

    // Remember this handler so the cleanup can remove it.
    handlerRef.current = handleNewToken;
    // bind('token.created', handler): run the handler for every event with this name on the
    // channel. The server publishes it with pusher.trigger('pulse', 'token.created', token).
    // 'token.created' is the EVENT NAME CONTRACT with the server: whoever publishes (broadcast
    // route / poller / webhook) must use exactly this name on the 'pulse' channel.
    channelInstance.bind('token.created', handleNewToken);

    // CLEANUP: runs when the component unmounts (and before the effect re-runs).
    // Cleanup on unmount
    return () => {
      // Stop handling events for this component.
      isActive = false;
      // One fewer user of the feed.
      // Decrement on unmount: the matching half of `subscriberCount++` above.
      subscriberCount--;
      console.log(`📊 Subscriber count after unmount: ${subscriberCount}`);

      // Remove only THIS component's handler (other components keep theirs).
      // Unbind this component's handler
      // Make sure the handler and channel exist.
      if (handlerRef.current && channelInstance) {
        // unbind the exact function that was bound.
        channelInstance.unbind('token.created', handlerRef.current);
        handlerRef.current = null;
      }

      // Tear the connection down only when the LAST subscriber leaves.
      // Only cleanup when last subscriber unmounts
      if (subscriberCount === 0) {
        // Wait 100 ms first: React StrictMode and hot reload unmount and remount a component
        // immediately, and without the delay the socket would be torn down and rebuilt each time.
        // Wait a bit to see if another component will mount (handles React strict mode & hot reload)
        // setTimeout schedules the check.
        setTimeout(() => {
          // Re-check the count after the delay: if a component re-mounted in the meantime, keep the
          // connection.
          if (subscriberCount === 0) {
            console.log('🧹 Cleaning up Pusher (no subscribers left)...');
            
            // Unsubscribe from channel
            // Unsubscribe from the channel.
            if (channelInstance && pusherInstance) {
              try {
                // unbind_all removes every handler, unsubscribe leaves the channel.
                channelInstance.unbind_all();
                channelInstance.unsubscribe();
                console.log('✅ Unsubscribed from "pulse" channel');
              // Never let cleanup throw.
              } catch (err) {
                console.error('Error unsubscribing:', err);
              }
              // Forget the channel.
              channelInstance = null;
            }

            // Disconnect from Pusher
            // Close the WebSocket.
            if (pusherInstance) {
              try {
                // disconnect() closes the connection.
                pusherInstance.disconnect();
                console.log('🔌 Disconnected from Pusher');
              } catch (err) {
                console.error('Error disconnecting:', err);
              }
              // Reset the singleton so a later mount creates a fresh connection.
              pusherInstance = null;
              // And allow the state handlers to be attached again.
              connectionHandlersBound = false;
            }
          }
        // The 100 ms grace period.
        }, 100); // 100ms grace period
      }
    };
  // Dependency array: dispatch is stable, so this effect effectively runs once per mount.
  }, [dispatch]);
}
