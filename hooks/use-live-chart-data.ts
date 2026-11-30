// =====================================================================================
// FILE: hooks/use-live-chart-data.ts  -  A HOOK THAT KEEPS A ROLLING ARRAY OF { time, value }
// POINTS FOR ONE TOKEN'S CHART
// =====================================================================================
// KEYWORDS: custom hook, useRef for mutable data that must NOT re-render (dataPointsRef,
// lastPriceRef), useState for the array the chart reads, initialise ONCE per token id, append on
// price change, cap length (rolling window), deterministic fake history (S-curve + sine waves
// seeded by token id).
// HONEST NOTES: the history is SYNTHETIC (derived from the current price and 24h change), not real
// market history; the third effect is a no-op timer kept only to 'use' updateInterval; the hook is
// not mounted by the current pages (the chart components are available but not wired).
// 'use client'.
'use client';

// useRef: mutable values that survive renders without triggering them; useCallback: stable function
// identity.
import { useState, useEffect, useRef, useCallback } from 'react';
// Token type.
import { Token } from '@/store/tokensSlice';

// One chart point: an ISO time string and a numeric value.
export interface ChartDataPoint {
  time: string;
  value: number;
}

// Options: the token, how many points to keep, the (unused) interval and how many initial points to
// generate.
interface UseLiveChartDataOptions {
  token: Token;
  maxDataPoints?: number;
  updateInterval?: number; // milliseconds
  initialDataPoints?: number;
}

// useLiveChartData: returns { chartData, appendDataPoint }.
export function useLiveChartData({
  token,
  // Defaults: keep at most 100 points, 3 s interval, 24 initial points (one per hour).
  maxDataPoints = 100,
  updateInterval = 3000,
  initialDataPoints = 24,
}: UseLiveChartDataOptions) {
  // chartData = the array the chart renders.
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  // lastPriceRef: the last price we turned into a point (to detect a change without causing
  // renders).
  const lastPriceRef = useRef<number>(token.price);
  // dataPointsRef: the authoritative copy of the points (a ref avoids stale-closure problems in
  // effects).
  const dataPointsRef = useRef<ChartDataPoint[]>([]);
  // initializedTokenRef: which token id the history was generated for.
  const initializedTokenRef = useRef<string>('');

  // EFFECT 1 - initialise ONCE per token id: generate fake history, remember it, and mark the token
  // initialised.
  // Initialize chart data ONLY ONCE per token - never regenerate
  useEffect(() => {
    // Only initialize if this is a new token we haven't seen before
    // Only when the token id changed (a price tick must NOT regenerate history).
    if (initializedTokenRef.current !== token.id) {
      // Build the synthetic 24-point history.
      const initData = generateInitialData(token, initialDataPoints);
      dataPointsRef.current = initData;
      lastPriceRef.current = token.price;
      initializedTokenRef.current = token.id; // Mark this token as initialized
      
      // requestAnimationFrame defers the setState to the next frame (avoids a synchronous state
      // update inside an effect, which the React Compiler lint rule discourages).
      // Update state in next tick to avoid sync state updates
      requestAnimationFrame(() => {
        setChartData(initData);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token.id, initialDataPoints]); // Only re-init if token ID changes

  // EFFECT 2 - on every price change append a new point.
  // Update chart when token price changes
  useEffect(() => {
    // No change since the last point -> nothing to do.
    if (lastPriceRef.current === token.price) return;

    // New point stamped with the current time and the new price.
    const newDataPoint: ChartDataPoint = {
      time: new Date().toISOString(),
      value: token.price,
    };

    // Copy + append (never mutate the previous array).
    const updatedData = [...dataPointsRef.current, newDataPoint];

    // Rolling window: drop the OLDEST point when over the cap (`shift()` removes index 0).
    // Keep only the most recent data points
    if (updatedData.length > maxDataPoints) {
      updatedData.shift();
    }

    // Update the ref and the state together.
    dataPointsRef.current = updatedData;
    setChartData(updatedData);
    lastPriceRef.current = token.price;
  }, [token.price, maxDataPoints]);

  // appendDataPoint: lets a parent push a custom point (e.g. from a WebSocket tick); useCallback
  // keeps its identity stable.
  const appendDataPoint = useCallback((dataPoint: ChartDataPoint) => {
    const updatedData = [...dataPointsRef.current, dataPoint];
    if (updatedData.length > maxDataPoints) {
      updatedData.shift();
    }
    dataPointsRef.current = updatedData;
    setChartData(updatedData);
  }, [maxDataPoints]);

  // EFFECT 3: a placeholder heartbeat timer (does nothing today).
  // Use the updateInterval param to keep the linter happy and optionally allow
  // periodic housekeeping in the future. This currently does not change data.
  useEffect(() => {
    const id = setInterval(() => {
      // no-op heartbeat for future polling/housekeeping
    }, updateInterval);
    return () => clearInterval(id);
  }, [updateInterval]);

  // Public API of the hook.
  return {
    chartData,
    appendDataPoint,
  };
}

// generateInitialData: DETERMINISTIC (no Math.random) fake 'last 24 hours' curve ending at the
// current price.
// Generate initial historical data - STABLE, smooth curve like professional platforms
function generateInitialData(token: Token, dataPoints: number): ChartDataPoint[] {
  // Current time, ms.
  const now = Date.now();
  const data: ChartDataPoint[] = [];
  
  // Current price and the 24h change as a decimal (5% -> 0.05).
  const currentPrice = token.price;
  const change24h = token.priceChange24h / 100; // Convert percentage to decimal
  
  // Calculate starting price 24h ago based on current price and 24h change
  // If price is up 5%, then 24h ago it was: current / (1 + 0.05)
  // Reverse-engineer the price 24 h ago: current = start x (1 + change)  =>  start = current / (1 +
  // change).
  const startPrice = currentPrice / (1 + change24h);
  
  // Use token ID as consistent seed for reproducibility
  // Seed for the waves: the numeric id, or the first letter's char code as a fallback.
  const tokenSeed = parseInt(token.id) || token.symbol.charCodeAt(0);
  
  // Create smooth, natural-looking progression
  // One point per iteration, oldest first.
  for (let i = 0; i < dataPoints; i++) {
    // Hourly spacing: the earliest point is (n-1) hours ago.
    const timeOffset = (dataPoints - i - 1) * 60 * 60 * 1000; // hourly data
    const time = new Date(now - timeOffset).toISOString();
    
    // progress runs 0 -> 1 across the series.
    const progress = i / (dataPoints - 1); // 0 to 1
    
    // S-CURVE (ease-in-out): quadratic ease for the first half, mirrored for the second, so the
    // line eases from the start price to the current price.
    // Smooth S-curve progression (sigmoid-like) for natural price movement
    const smoothProgress = progress < 0.5 
      ? 2 * progress * progress 
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    
    // Base value = linear blend between start and current by the eased progress.
    const baseValue = startPrice + (currentPrice - startPrice) * smoothProgress;
    
    // Two small sine waves (different frequencies, offset by the seed) add a natural wobble without
    // randomness.
    // Add very subtle, deterministic wave pattern (not random noise)
    const wave1 = Math.sin((progress * Math.PI * 2) + tokenSeed) * currentPrice * 0.008;
    const wave2 = Math.sin((progress * Math.PI * 4) + tokenSeed * 2) * currentPrice * 0.004;
    
    const value = baseValue + wave1 + wave2;
    
    data.push({
      time,
      // Floor at 50% of the current price so a wave can never create a negative/zero value.
      value: Math.max(value, currentPrice * 0.5), // Prevent negative prices
    });
  }
  
  return data;
}
