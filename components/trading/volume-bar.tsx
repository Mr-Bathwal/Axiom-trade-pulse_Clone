// =====================================================================================
// FILE: components/trading/volume-bar.tsx  -  VOLUME NUMBER + HORIZONTAL BAR (Volume column of the
// home table)
// =====================================================================================
// KEYWORDS: derived value (percentage), inline style width, relative scaling against the largest
// row (maxVolume), Tailwind transition.
// 'use client' (it sits under a client table).
'use client';

// formatNumber turns 125000000 into '125.00M'.
import { formatNumber } from '@/lib/utils';

// Props: this row's volume and the largest volume in the current filtered list.
interface VolumeBarProps {
  volume: number;
  maxVolume: number;
}

// The component: purely presentational, no state.
export function VolumeBar({ volume, maxVolume }: VolumeBarProps) {
  // Width of the bar = this volume as a % of the biggest one; Math.min caps it at 100 so it can
  // never overflow.
  const percentage = Math.min((volume / maxVolume) * 100, 100);
  
  // RENDER: the formatted number on top, then a grey track (rounded, overflow hidden) with a
  // gradient fill inside it. The fill's width is the ONLY dynamic style: set inline from
  // `percentage`; `transition-all duration-300` animates the bar smoothly when it changes.
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-white/90">${formatNumber(volume)}</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
