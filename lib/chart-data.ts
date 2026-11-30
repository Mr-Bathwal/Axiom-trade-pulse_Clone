// FILE: lib/chart-data.ts - TWO MOCK DATA GENERATORS for charts (24 hourly points and N daily
// points). HONEST NOTE: both use Math.random(), so the series CHANGES each call; they are demo
// data, not market history, and are not used by the mounted pages.
// Token type.
import { Token } from '@/store/tokensSlice';

// generateChartData: 24 hourly points ending now.
// Generate mock 24h price data for charts
export function generateChartData(token: Token): { time: string; value: number }[] {
  const now = Date.now();
  const dataPoints = 24; // 24 hours
  const data: { time: string; value: number }[] = [];
  
  // Anchor values: current price and the 24h change as a decimal.
  const basePrice = token.price;
  const change = token.priceChange24h / 100; // Convert percentage to decimal
  // Noise amplitude proportional to the size of the move.
  const volatility = Math.abs(change) * 0.3; // Volatility factor
  
  // One point per hour; `time` is only the date part (split on 'T').
  for (let i = 0; i < dataPoints; i++) {
    const time = new Date(now - (dataPoints - i) * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Generate price with trend
    // progress 0..1 along the series.
    const progress = i / dataPoints;
    // A linear trend toward the current price (earlier points differ by change x progress).
    const trendEffect = basePrice * change * progress;
    // Random walk term: (rand - 0.5) x price x volatility = symmetric noise.
    const randomWalk = (Math.random() - 0.5) * basePrice * volatility;
    const value = basePrice - trendEffect + randomWalk;
    
    data.push({
      time,
      // Floor at 80% of the price so noise cannot go negative.
      value: Math.max(value, basePrice * 0.8), // Prevent negative prices
    });
  }
  
  return data;
}

// generateHistoricalData: the same idea for `days` daily points (default 30), more volatility,
// floor 50%.
// Generate longer historical data for detail view
export function generateHistoricalData(token: Token, days: number = 30): { time: string; value: number }[] {
  const now = Date.now();
  const data: { time: string; value: number }[] = [];
  
  const basePrice = token.price;
  const change = token.priceChange24h / 100;
  const volatility = Math.abs(change) * 0.5;
  
  for (let i = 0; i < days; i++) {
    const time = new Date(now - (days - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const progress = i / days;
    const trendEffect = basePrice * change * progress;
    const randomWalk = (Math.random() - 0.5) * basePrice * volatility;
    const value = basePrice - trendEffect + randomWalk;
    
    data.push({
      time,
      value: Math.max(value, basePrice * 0.5),
    });
  }
  
  return data;
}
