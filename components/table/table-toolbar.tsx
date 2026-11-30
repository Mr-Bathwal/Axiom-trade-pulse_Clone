// =====================================================================================
// FILE: components/table/table-toolbar.tsx  -  SEARCH + ACTION BUTTONS + FILTERS BAR ABOVE THE
// TABLE
// =====================================================================================
// KEYWORDS: controlled component / "lifting state up" - this component owns NO state. Every value
// comes in as a prop and every
//           change goes out through a callback prop (onSearchChange, onPriceRangeChange ...). The
// parent (TradingTable) owns the state.
//           Composition: <TableSearch/> and <TableFilters/> are smaller child components.
// NOTE: there is NO debounce - filtering runs on every keystroke (cheap here because the list is
// only a handful of tokens).
// 'use client': the buttons use onClick handlers, so it is a Client Component.
'use client';

// shadcn/ui-style Button.
import { Button } from '@/components/ui/button';
// lucide-react SVG icons.
import { Download, Heart, RefreshCw } from 'lucide-react';
// Search input (value + onChange).
import { TableSearch } from './table-search';
// Price-range / volume-range dropdowns plus a reset button.
import { TableFilters } from './table-filters';

// Props contract - values the parent hands DOWN (searchValue, priceRange, volumeRange,
// showFavoritesOnly) and callbacks the parent hands DOWN so this component can send events UP.
interface TableToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  priceRange: string;
  volumeRange: string;
  onPriceRangeChange: (value: string) => void;
  onVolumeRangeChange: (value: string) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  onExport: () => void;
  onToggleFavorites: () => void;
  showFavoritesOnly: boolean;
}

// Destructure every prop in the parameter list.
export function TableToolbar({
  searchValue,
  onSearchChange,
  priceRange,
  volumeRange,
  onPriceRangeChange,
  onVolumeRangeChange,
  onResetFilters,
  onRefresh,
  onExport,
  onToggleFavorites,
  showFavoritesOnly,
}: TableToolbarProps) {
  // RENDER: a column with two rows.
  //   - Row 1: the search box on the left (TableSearch is controlled: value comes from the parent,
  // typing calls onSearchChange(newText), which updates the parent's state) and three buttons on
  // the right:
  //       Favorites -> onToggleFavorites (parent flips showFavoritesOnly; the button is pink when
  // active),
  //       Refresh   -> onRefresh (in the parent it is `() => refetch()`, so React Query refetches
  // /api/tokens immediately),
  //       Export CSV -> onExport (builds and downloads a CSV of the filtered rows, see handleExport
  // in trading-table.tsx).
  //   - Row 2: <TableFilters/> = price and volume dropdowns and a reset button; it only forwards
  // props/callbacks, the state lives in the parent.
  return (
    <div className="flex flex-col gap-4 mb-6">
      {/* Top Row: Search + Actions */}
      <div className="flex items-center justify-between">
        <TableSearch value={searchValue} onChange={onSearchChange} />
        
        <div className="flex items-center gap-2">
          <Button
            variant={showFavoritesOnly ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleFavorites}
            className={showFavoritesOnly ? 'bg-pink-600 hover:bg-pink-700' : 'bg-white/5 border-white/10 hover:bg-white/10'}
          >
            <Heart className={`h-4 w-4 mr-2 ${showFavoritesOnly ? 'fill-white' : ''}`} />
            Favorites
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="bg-white/5 border-white/10 hover:bg-white/10"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            className="bg-white/5 border-white/10 hover:bg-white/10"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Bottom Row: Filters */}
      <TableFilters
        priceRange={priceRange}
        volumeRange={volumeRange}
        onPriceRangeChange={onPriceRangeChange}
        onVolumeRangeChange={onVolumeRangeChange}
        onReset={onResetFilters}
      />
    </div>
  );
}
