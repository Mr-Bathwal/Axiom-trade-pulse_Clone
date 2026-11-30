// FILE: components/trading/market-stats-bar.tsx - A 4-CARD SUMMARY STRIP (24h volume, market cap,
// gainers/losers, average change) computed from the token list
// KEYWORDS: useMemo derived statistics, Array.reduce / filter, conditional colours, template-
// literal classNames. HONEST NOTES: not mounted by the current pages; `avgChange` divides by
// tokens.length, so an EMPTY list gives NaN (0/0) - a guard would be needed in production.
// 'use client'.
'use client';

// useMemo caches the statistics until `tokens` changes.
import { useMemo } from 'react';
// Icons for the four cards.
import { TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react';
// Token type.
import { Token } from '@/store/tokensSlice';
// formatNumber: compact numbers (1.2B / 3.4M / 5.6K).
import { formatNumber } from '@/lib/utils';

// Props: the token list.
interface MarketStatsBarProps {
  tokens: Token[];
}

// MarketStatsBar.
export function MarketStatsBar({ tokens }: MarketStatsBarProps) {
  // stats: all aggregates in ONE memoised object.
  const stats = useMemo(() => {
    // reduce(fn, 0): sum of every token's 24h volume (the 0 is the starting accumulator).
    const totalVolume = tokens.reduce((sum, token) => sum + token.volume24h, 0);
    const totalMarketCap = tokens.reduce((sum, token) => sum + token.marketCap, 0);
    // Counts: tokens up / down over 24h.
    const gainers = tokens.filter(t => t.priceChange24h > 0).length;
    const losers = tokens.filter(t => t.priceChange24h < 0).length;
    // Average change = sum of changes / number of tokens (NaN for an empty list).
    const avgChange = tokens.reduce((sum, token) => sum + token.priceChange24h, 0) / tokens.length;

    return {
      totalVolume,
      totalMarketCap,
      gainers,
      losers,
      avgChange,
    };
  }, [tokens]);

  // RENDER: full-width translucent bar; inside, a 2-column (4 on md+) grid of cards.
  return (
    <div className="w-full bg-[#13131a]/50 border-b border-white/10 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: 24h volume. */}
          {/* Total Volume */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <div className="text-xs text-white/40">24h Volume</div>
              <div className="text-sm font-bold text-white">${formatNumber(stats.totalVolume)}</div>
            </div>
          </div>

          {/* Card 2: market cap. */}
          {/* Total Market Cap */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Activity className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <div className="text-xs text-white/40">Market Cap</div>
              <div className="text-sm font-bold text-white">${formatNumber(stats.totalMarketCap)}</div>
            </div>
          </div>

          {/* Card 3: gainers / losers counts, green and red. */}
          {/* Gainers/Losers */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <div className="text-xs text-white/40">Gainers / Losers</div>
              <div className="text-sm font-bold">
                <span className="text-green-400">{stats.gainers}</span>
                <span className="text-white/40 mx-1">/</span>
                <span className="text-red-400">{stats.losers}</span>
              </div>
            </div>
          </div>

          {/* Card 4: average change - icon, colour and sign all switch on `avgChange >= 0`. */}
          {/* Average Change */}
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
              stats.avgChange >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'
            }`}>
              {stats.avgChange >= 0 ? (
                <TrendingUp className="h-5 w-5 text-green-400" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-400" />
              )}
            </div>
            <div>
              <div className="text-xs text-white/40">Avg Change</div>
              <div className={`text-sm font-bold ${
                stats.avgChange >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {stats.avgChange >= 0 ? '+' : ''}{stats.avgChange.toFixed(2)}%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
