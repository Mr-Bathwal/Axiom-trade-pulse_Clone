// FILE: components/trading/status-badge.tsx - A BADGE THAT LABELS A TOKEN BY ITS 24h CHANGE.
// KEYWORDS: threshold ladder with early returns (>= 10 Hot, >= 5 Rising, <= -5 Cold, else Stable),
// icon + text (not colour alone), presentational.
// 'use client'.
'use client';

// Badge = the shared pill component.
import { Badge } from '@/components/ui/badge';
// One icon per state.
import { Flame, TrendingUp, Snowflake, Minus } from 'lucide-react';

// Prop: the 24 h change in percent.
interface StatusBadgeProps {
  priceChange24h: number;
}

// StatusBadge.
export function StatusBadge({ priceChange24h }: StatusBadgeProps) {
  // Rule 1: up 10% or more -> 'Hot' (orange, flame).
  if (priceChange24h >= 10) {
    return (
      <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30 hover:bg-orange-500/30">
        <Flame className="h-3 w-3 mr-1" />
        Hot
      </Badge>
    );
  }
  
  // Rule 2: up 5% or more -> 'Rising' (green).
  if (priceChange24h >= 5) {
    return (
      <Badge className="bg-green-500/20 text-green-400 border-green-500/30 hover:bg-green-500/30">
        <TrendingUp className="h-3 w-3 mr-1" />
        Rising
      </Badge>
    );
  }
  
  // Rule 3: down 5% or more -> 'Cold' (blue, snowflake). NOTE: the ladder is ASYMMETRIC - there is
  // no 'Hot'-style label for a crash, only 'Cold'.
  if (priceChange24h <= -5) {
    return (
      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/30">
        <Snowflake className="h-3 w-3 mr-1" />
        Cold
      </Badge>
    );
  }
  
  // Default: 'Stable' (outline badge).
  return (
    <Badge variant="outline" className="border-white/10 text-white/40">
      <Minus className="h-3 w-3 mr-1" />
      Stable
    </Badge>
  );
}
