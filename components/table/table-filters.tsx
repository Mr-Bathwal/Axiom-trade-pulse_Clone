// FILE: components/table/table-filters.tsx - TWO DROPDOWNS (price range, 24h volume range) + a
// reset button. KEYWORDS: controlled Select (value + onValueChange), option VALUES are the strings
// the table's filter switch expects, props-down/events-up (no state here).
// 'use client'.
'use client';

// Select primitives (Radix Select via the UI kit): root, content, item, trigger, value.
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// Reset button + icon.
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

// Props: the two selected values and their change callbacks, plus onReset.
interface TableFiltersProps {
  priceRange: string;
  volumeRange: string;
  onPriceRangeChange: (value: string) => void;
  onVolumeRangeChange: (value: string) => void;
  onReset: () => void;
}

// TableFilters: purely controlled; the parent (TradingTable) owns the state.
export function TableFilters({
  priceRange,
  volumeRange,
  onPriceRangeChange,
  onVolumeRangeChange,
  onReset,
}: TableFiltersProps) {
  // RENDER: row with two dropdowns and an icon button.
  return (
    <div className="flex items-center gap-3">
      {/* Price filter: value strings ('under-1', '1-10', '10-100', 'over-100') must match */}
      {/* the switch cases in trading-table.tsx's filteredTokens. */}
      {/* Price Range Filter */}
      <Select value={priceRange} onValueChange={onPriceRangeChange}>
        <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white">
          <SelectValue placeholder="Price Range" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Prices</SelectItem>
          <SelectItem value="under-1">Under $1</SelectItem>
          <SelectItem value="1-10">$1 - $10</SelectItem>
          <SelectItem value="10-100">$10 - $100</SelectItem>
          <SelectItem value="over-100">Over $100</SelectItem>
        </SelectContent>
      </Select>

      {/* Volume filter: 'under-1m' ... 'over-100m' (again matched in the parent's switch). */}
      {/* Volume Range Filter */}
      <Select value={volumeRange} onValueChange={onVolumeRangeChange}>
        <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white">
          <SelectValue placeholder="Volume (24h)" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Volumes</SelectItem>
          <SelectItem value="under-1m">Under $1M</SelectItem>
          <SelectItem value="1m-10m">$1M - $10M</SelectItem>
          <SelectItem value="10m-100m">$10M - $100M</SelectItem>
          <SelectItem value="over-100m">Over $100M</SelectItem>
        </SelectContent>
      </Select>

      {/* Reset: calls onReset (the parent sets both filters back to 'all' and clears the */}
      {/* search). */}
      {/* Reset Button */}
      <Button
        variant="outline"
        size="icon"
        onClick={onReset}
        className="bg-white/5 border-white/10 hover:bg-white/10"
      >
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}
