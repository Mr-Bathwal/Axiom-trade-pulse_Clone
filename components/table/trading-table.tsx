// =====================================================================================
// FILE: components/table/trading-table.tsx  -  THE MAIN TOKEN TABLE ON THE HOME PAGE ("/")
// (app/page.tsx renders <TradingTable />)
// =====================================================================================
// KEYWORDS: TanStack Table (headless, column defs, sorting), React Query (useQuery, 30 s refetch),
// Redux Toolkit (useSelector,
//           useDispatch), useMemo / useCallback (memoisation), framer-motion, derived state
// (filteredTokens), CSV export (Blob).
// DATA FLOW:  fetchTokens() --(useQuery)--> `data` --(useEffect + dispatch(setTokens))--> Redux
// store --(useSelector)--> `tokens`
//             --(useMemo filter)--> filteredTokens --(useReactTable)--> table rows
// --(flexRender)--> <tr>/<td>.
// HONEST NOTE: the 3-second price movement on THIS page is a CLIENT-SIDE SIMULATION
// (simulatePriceUpdate in a setInterval).
//              The real Pusher WebSocket hook (hooks/use-pusher-updates.ts) is mounted on the
// /pulse page, not here.
//              The big comment above the component says "via Pusher" - read the code, the ticker
// below is a local simulation.
//              The same docblock mentions a 'debounced search', but table-toolbar.tsx has no
// debounce: it filters on every keystroke.
/**
 * Trading Table Component
 * 
 * Main data table displaying comprehensive token trading information with:
 * - Real-time price updates via Pusher WebSocket (every 3s)
 * - Advanced filtering (search, price range, volume range, favorites)
 * - Sortable columns with TanStack Table
 * - Interactive sparkline charts for price trends
 * - Volume visualization bars
 * - Export to CSV functionality
 * - Smooth color transitions on price changes
 * - Responsive hover effects and click actions
 * 
 * @architecture
 * - Uses Redux Toolkit for global token state management
 * - TanStack Query for server state & caching (30s refetch interval)
 * - TanStack Table for column sorting and row management
 * - Framer Motion for smooth animations and transitions
 * - Memoized components & callbacks for performance optimization
 * 
 * @performance
 * - Memoized column definitions to prevent unnecessary re-renders
 * - useCallback for stable function references
 * - useMemo for filtered data computation
 * - Debounced search input (handled by TableToolbar)
 * - Virtual scrolling ready (table structure supports it)
 * 
 * @realTimeData
 * - Token prices update every 3s via simulatePriceUpdate
 * - Smooth color transitions on price changes (green for up, red for down)
 * - Real-time updates from Moralis API and CoinGecko
 * - Pusher WebSocket integration for live market data
 * 
 * @usage
 * ```tsx
 * <TradingTable />
 * ```
 */

// 'use client': this file uses hooks (useState, useEffect, useSelector) and event handlers, so it
// must be a Client Component.
'use client';

// React hooks: useState (local UI state), useEffect (side effects), useMemo (cache a computed
// value), useCallback (cache a function identity).
import { useEffect, useMemo, useState, useCallback } from 'react';
// TanStack Table v8 is HEADLESS: it gives sorting/row logic but renders nothing; WE render the
// <table> markup ourselves.
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
// react-redux hooks: useSelector READS the store, useDispatch gives the function used to SEND
// actions.
import { useDispatch, useSelector } from 'react-redux';
// next/image: optimised <Image> component for the token logos.
import Image from 'next/image';
// React Query's useQuery: fetching + caching + background refetching of SERVER state.
import { useQuery } from '@tanstack/react-query';
// framer-motion `motion` components: animated price flash and row fade-in.
import { motion } from 'framer-motion';
import { ArrowUpDown, TrendingUp, TrendingDown, Heart } from 'lucide-react';
// The Token TYPE and the Redux ACTION creators (setTokens, updateTokenPrice, toggleFavorite) come
// from the slice file.
import { Token } from '@/store/tokensSlice';
import { setTokens, updateTokenPrice, toggleFavorite } from '@/store/tokensSlice';
// RootState = the type of the whole Redux state, used to type the selector.
import { RootState } from '@/store';
// fetchTokens = real REST call to /api/tokens (falls back to MOCK_TOKENS); simulatePriceUpdate =
// the random price nudge.
import { fetchTokens, simulatePriceUpdate } from '@/lib/api/tokens';
// Small pure helpers that format numbers as $price, +x.xx%, 1.2M etc.
import { formatPrice, formatPercentage, formatNumber } from '@/lib/utils';
import { Button } from '@/components/ui/button';
// Child components: the toolbar (search/filters/export) and three tiny presentational pieces
// (status badge, volume bar, SVG sparkline).
import { TableToolbar } from './table-toolbar';
import { StatusBadge } from '@/components/trading/status-badge';
import { VolumeBar } from '@/components/trading/volume-bar';
import { SparklineChart } from '@/components/trading/sparkline-chart';

/**
 * TradingTable Function Component
 * 
 * Main export that renders the complete trading table UI with filters,
 * tabs, and real-time token data.
 */
// The component. It owns: the Redux read, React Query fetch, filter state, the ticker, the column
// config, and the render.
// CROSS-QUESTIONS ON THIS FILE (brief answers):
//  Q: WHY TanStack Table and not a hand-written <table>?  A: it is HEADLESS - it gives sorting/row
// models and column definitions but no markup, so we keep full control of styling; sorting would
// otherwise be hand-rolled.
//  Q: WHY useMemo for columns?  A: column definitions are objects/functions; re-creating them every
// render makes the table rebuild its model. useMemo keeps the same array until its dependencies
// change (note maxVolume changes every tick).
//  Q: WHY derive filteredTokens with useMemo instead of storing it in state?  A: it is a pure
// function of tokens + filters; storing it would duplicate data and risk it going stale.
//  Q: WHY dispatch to Redux for favourites instead of local state?  A: the same list is shared with
// other views and must survive sorting/filtering; local state per row would be lost on re-render.
//  Q: Is the 3-second price change real?  A: no - simulatePriceUpdate nudges prices client-side;
// real updates come over the Pusher WebSocket on /pulse.
export function TradingTable() {
  // ============================================================================
  // State Management
  // ============================================================================
  
  // dispatch = send actions to Redux (setTokens / updateTokenPrice / toggleFavorite).
  const dispatch = useDispatch();
  // useSelector SUBSCRIBES this component to state.tokens.tokens: whenever that array changes
  // (Immer gives a new reference) it re-renders.
  const tokens = useSelector((state: RootState) => state.tokens.tokens);
  
  // Table sorting state (managed by TanStack Table)
  // TanStack's sorting state, e.g. [{ id: 'price', desc: true }]. It is CONTROLLED: we own it here
  // and pass it to useReactTable below.
  const [sorting, setSorting] = useState<SortingState>([]);
  
  // UI state for tabs and filters
  // activeTab and activeTime only highlight the buttons in the top bar; they do NOT filter the data
  // (cosmetic UI).
  const [activeTab, setActiveTab] = useState('trending');
  const [activeTime, setActiveTime] = useState('1h');
  
  // Filter state
  // FILTER STATE (local, not Redux - only this component needs it): free-text search...
  const [searchTerm, setSearchTerm] = useState('');
  // ...price bucket ('all' | 'under-1' | '1-10' | '10-100' | 'over-100')...
  const [priceRange, setPriceRange] = useState('all');
  // ...volume bucket ('all' | 'under-1m' | '1m-10m' | '10m-100m' | 'over-100m')...
  const [volumeRange, setVolumeRange] = useState('all');
  // ...and a favourites-only toggle.
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // ============================================================================
  // Data Fetching with TanStack Query
  // ============================================================================
  
  /**
   * Fetch tokens from API with automatic caching and refetching
   * - Query key: ['tokens'] for cache identification
   * - Refetch interval: 30s to keep data fresh
   * - Automatic background refetch on window focus
   */
  // useQuery: key ['tokens'] is the CACHE KEY; queryFn does the fetch. Returns data, a first-load
  // flag (isLoading) and refetch().
  const { data, isLoading, refetch } = useQuery({
    // queryKey: identifies this query in React Query's cache (same key = shared/de-duplicated).
    queryKey: ['tokens'],
    // queryFn: the function that actually fetches (lib/api/tokens.ts -> GET /api/tokens).
    queryFn: fetchTokens,
    // refetchInterval: React Query polls every 30 s in the background (the REST half of 'live'). It
    // also refetches on window focus by default.
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  /**
   * Update Redux store when new data arrives from API
   * This syncs server state with global client state
   */
  // SYNC server state -> client state: every time React Query delivers new `data`, copy it into the
  // Redux store.
  useEffect(() => {
    // Guard: `data` is undefined until the first fetch finishes.
    if (data) {
      // setTokens REPLACES the whole token list in Redux. HONEST NOTE: that means ticker-simulated
      // prices, isFavorite flags and WebSocket-added tokens are overwritten whenever React Query
      // delivers changed data (every 30 s refetch).
      dispatch(setTokens(data));
    }
  // Dependency array: re-run only when `data` changes (dispatch is stable).
  }, [data, dispatch]);
  
  // ============================================================================
  // Filtering Logic (Memoized for Performance)
  // ============================================================================
  
  /**
   * Filter tokens based on multiple criteria
   * 
   * Memoized to prevent unnecessary recalculation on every render.
   * Only recomputes when dependencies change.
   * 
   * Filters applied:
   * 1. Text search (symbol or name)
   * 2. Favorites toggle
   * 3. Price range (under $1, $1-10, $10-100, over $100)
   * 4. Volume range (under 1M, 1M-10M, 10M-100M, over 100M)
   * 
   * @performance O(n) complexity, runs in single pass through tokens array
   */
  // DERIVED STATE: filteredTokens is computed from tokens + filter state, never stored. useMemo
  // recomputes only when a dependency changes.
  const filteredTokens = useMemo(() => {
    // Copy the array first ([...tokens]) so we never mutate the Redux state; each filter below
    // narrows `result`.
    let result = [...tokens];
    
    // FILTER 1 - text search: case-insensitive match on symbol OR name.
    // Text search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        (token) =>
          token.symbol.toLowerCase().includes(search) ||
          token.name.toLowerCase().includes(search)
      );
    }
    
    // Favorites filter
    // FILTER 2 - favourites only (token.isFavorite is set by the toggleFavorite reducer).
    if (showFavoritesOnly) {
      result = result.filter((token) => token.isFavorite);
    }
    
    // Price range filter
    // FILTER 3 - price bucket. 'all' means skip this filter.
    if (priceRange !== 'all') {
      result = result.filter((token) => {
        const price = token.price;
        // switch maps the selected bucket to a numeric range test.
        switch (priceRange) {
          case 'under-1': return price < 1;
          case '1-10': return price >= 1 && price < 10;
          case '10-100': return price >= 10 && price < 100;
          case 'over-100': return price >= 100;
          default: return true;
        }
      });
    }
    
    // FILTER 4 - 24 h volume bucket (1M = 1,000,000 etc.).
    // Volume range filter
    if (volumeRange !== 'all') {
      result = result.filter((token) => {
        const volume = token.volume24h;
        switch (volumeRange) {
          case 'under-1m': return volume < 1000000;
          case '1m-10m': return volume >= 1000000 && volume < 10000000;
          case '10m-100m': return volume >= 10000000 && volume < 100000000;
          case 'over-100m': return volume >= 100000000;
          default: return true;
        }
      });
    }
    
    // Return the narrowed list; the table renders exactly this array.
    return result;
  // Dependencies: recompute when the source tokens or ANY filter changes.
  }, [tokens, searchTerm, priceRange, volumeRange, showFavoritesOnly]);
  
  // EXPORT: build a CSV of the CURRENTLY FILTERED rows and trigger a browser download. useCallback
  // keeps the function identity stable between renders.
  const handleExport = useCallback(() => {
    // CSV header row.
    const headers = ['Symbol', 'Name', 'Price', '24h Change %', 'Volume 24h', 'Market Cap', 'Liquidity', 'Holders'];
    // One array per row; toFixed fixes the number of decimals (holders falls back to 0).
    const csvData = filteredTokens.map((token) => [
      token.symbol,
      token.name,
      token.price.toFixed(6),
      token.priceChange24h.toFixed(2),
      token.volume24h.toFixed(2),
      token.marketCap.toFixed(2),
      token.liquidity.toFixed(2),
      token.holders || 0,
    ]);
    
    // Join cells with ',' and rows with '\n' (note: no quoting, so a comma inside a name would
    // break the CSV).
    const csv = [headers, ...csvData].map((row) => row.join(',')).join('\n');
    // Blob = in-memory file with MIME type text/csv.
    const blob = new Blob([csv], { type: 'text/csv' });
    // createObjectURL makes a temporary blob: URL pointing at that Blob.
    const url = URL.createObjectURL(blob);
    // Create a hidden <a download> link, ...
    const a = document.createElement('a');
    a.href = url;
    // ...named axiom-tokens-YYYY-MM-DD.csv (ISO date, time part cut off)...
    a.download = `axiom-tokens-${new Date().toISOString().split('T')[0]}.csv`;
    // ...attach, click programmatically (starts the download), detach...
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // ...and release the blob URL so it does not leak memory.
    URL.revokeObjectURL(url);
  // Re-create the callback only when filteredTokens changes.
  }, [filteredTokens]);
  
  // Reset the three filters (the favourites toggle is intentionally not reset). Empty deps: only
  // uses setState functions, which are stable.
  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setPriceRange('all');
    setVolumeRange('all');
  }, []);
  
  // Toggle favourite = dispatch to Redux, so the heart state is shared and survives re-
  // sorting/filtering.
  const handleToggleFavorite = useCallback((tokenId: string) => {
    dispatch(toggleFavorite(tokenId));
  }, [dispatch]);

  // SPARKLINE DATA: 20 random points around the current price. Mock data - NOT real history (it is
  // regenerated whenever the cell re-renders).
  // Generate mock sparkline data for each token
  const generateSparklineData = useCallback((token: Token) => {
    // Centre of the fake line.
    const basePrice = token.price;
    // Amplitude is derived from the absolute 24 h change, so bigger movers get wigglier lines.
    const volatility = Math.abs(token.priceChange24h) / 100;
    // Array of 20 zeros mapped to random values near basePrice.
    return new Array(20).fill(0).map(() => {
      const randomChange = (Math.random() - 0.5) * volatility * basePrice;
      return basePrice + randomChange;
    });
  }, []);

  // Largest 24 h volume among the filtered rows - the denominator that VolumeBar uses to draw each
  // bar's width.
  // Calculate max volume for volume bars
  const maxVolume = useMemo(() => {
    return Math.max(...filteredTokens.map(t => t.volume24h));
  }, [filteredTokens]);

  // THE TICKER (simulation): every 3 s, nudge every token's price and write it to Redux.
  useEffect(() => {
    // setInterval returns an id so we can cancel it.
    const interval = setInterval(() => {
      tokens.forEach((token) => {
        // simulatePriceUpdate returns { price, priceChange24h } (about +/-1% per tick).
        const update = simulatePriceUpdate(token);
        // updateTokenPrice({ id, price, priceChange24h }): the reducer finds the token by id and
        // mutates it (Immer makes it immutable).
        dispatch(updateTokenPrice({ id: token.id, ...update }));
      });
    }, 3000);
    // CLEANUP: clear the interval on unmount / before the effect re-runs, otherwise timers would
    // stack up.
    return () => clearInterval(interval);
  // Re-subscribes when `tokens` changes - which happens after every tick, so the interval is torn
  // down and recreated each time (works, but wasteful).
  }, [tokens, dispatch]);

  // COLUMN DEFINITIONS for TanStack Table. useMemo<ColumnDef<Token>[]> keeps the SAME array between
  // renders so the table does not rebuild columns every tick.
  const columns = useMemo<ColumnDef<Token>[]>(
    () => [
      // Column 1 - favourite heart (id only: it is not tied to a data field).
      {
        id: 'favorite',
        header: '',
        // `cell` renders the heart button; its onClick dispatches toggleFavorite for THIS row's
        // token id.
        // The favourite cell: a ghost button wrapping a Lucide heart; the heart is filled/coloured
        // when row.original.isFavorite is true (see its className).
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleFavorite(row.original.id)}
            className="h-8 w-8 p-0 hover:bg-transparent"
          >
            {/* Heart icon: colour and fill switch with the favourite flag; `transition- */}
            {/* colors` animates the change. */}
            <Heart
              className={`h-4 w-4 transition-colors ${
                row.original.isFavorite ? 'fill-pink-500 text-pink-500' : 'text-gray-400'
              }`}
            />
          </Button>
        ),
      },
      // Column 2 - Token name + logo. accessorKey: 'name' tells TanStack which field to read and
      // SORT by.
      {
        accessorKey: 'name',
        // `header` is a render function; clicking it toggles sorting for this column (asc <->
        // desc).
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            Token <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // `cell` shows the logo if one exists; onError hides a broken image and reveals the
        // gradient fallback circle (initials).
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            {/* Logo image when the token has one; its onError hides it and reveals the */}
            {/* initials fallback that follows (the next sibling). */}
            {row.original.logo ? (
              <Image
                src={row.original.logo}
                alt={row.original.symbol}
                width={32}
                height={32}
                className="h-8 w-8 rounded-full"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                  img.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            {/* Fallback avatar: a gradient circle with the first two letters of the symbol */}
            {/* (hidden when the image loaded, shown if it fails). */}
            <div className={`h-8 w-8 rounded-full bg-linear-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm ${row.original.logo ? 'hidden' : ''}`}>
              {row.original.symbol.slice(0, 2)}
            </div>
            {/* Name and symbol stacked. */}
            <div>
              <div className="font-semibold">{row.original.name}</div>
              <div className="text-sm text-muted-foreground">{row.original.symbol}</div>
            </div>
          </div>
        ),
      },
      // Column 3 - Price (sortable).
      {
        accessorKey: 'price',
        // Sortable header button with the arrows icon.
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            Price <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // `cell`: a sparkline plus the price. generateSparklineData gives the 20 mock points for
        // the mini SVG chart.
        cell: ({ row }) => {
          // Fake series for this row's sparkline.
          const sparklineData = generateSparklineData(row.original);
          // Render: framer-motion div with key={price} - when the price changes the key changes,
          // React re-mounts it, and the `initial` -> `animate` transition makes the number FLASH
          // green/red then settle.
          return (
            <div className="flex items-center gap-3">
              {/* Price text wrapped in a motion.div whose `key` is the price: when the price */}
              {/* changes React re-mounts it and the initial->animate transition flashes it */}
              {/* green/red then settles to the normal colour. */}
              <motion.div
                key={row.original.price}
                initial={{ scale: 1.1, color: row.original.priceChange24h >= 0 ? '#10b981' : '#ef4444' }}
                animate={{ scale: 1, color: 'inherit' }}
                transition={{ duration: 0.3 }}
                className="font-mono font-semibold"
              >
                {formatPrice(row.original.price)}
              </motion.div>
              {/* Tiny SVG sparkline next to the price (mock series, see */}
              {/* generateSparklineData). */}
              <SparklineChart 
                data={sparklineData} 
                width={60} 
                height={24}
                isPositive={row.original.priceChange24h >= 0}
              />
            </div>
          );
        },
      },
      // Column 4 - 24 h change in %.
      {
        accessorKey: 'priceChange24h',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            24h % <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // `cell`: coloured % with an up/down arrow plus a StatusBadge (Hot >= +10%, Rising >= +5%,
        // Cold <= -5%, otherwise neutral).
        cell: ({ row }) => {
          // Raw % value.
          const value = row.original.priceChange24h;
          // Sign decides the colour and icon.
          const isPositive = value >= 0;
          return (
            <div className="space-y-2">
              {/* Percent change with a trend arrow, coloured by sign. */}
              <div className={`flex items-center gap-1 font-semibold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {formatPercentage(value)}
              </div>
              {/* Hot / Rising / Cold / neutral badge derived from the same number. */}
              <StatusBadge priceChange24h={value} />
            </div>
          );
        },
      },
      // Column 5 - Volume (24 h), drawn as a bar relative to maxVolume.
      {
        accessorKey: 'volume24h',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            Volume (24h) <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // `cell` renders <VolumeBar>: width = volume / maxVolume.
        cell: ({ row }) => (
          <VolumeBar 
            volume={row.original.volume24h} 
            maxVolume={maxVolume}
          />
        ),
      },
      // Column 6 - Market cap, formatted compactly (65000000000 -> 65.00B, K / M / B suffixes).
      {
        accessorKey: 'marketCap',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            Market Cap <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // `cell` formats the number with formatNumber.
        cell: ({ row }) => <div className="font-mono">${formatNumber(row.original.marketCap)}</div>,
      },
      // Column 7 - Liquidity, formatted the same way.
      {
        accessorKey: 'liquidity',
        header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="hover:bg-transparent"
          >
            Liquidity <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        ),
        // Plain `cell` formatter.
        cell: ({ row }) => <div className="font-mono">${formatNumber(row.original.liquidity)}</div>,
      },
      // Column 8 - Actions: Buy / Sell buttons. DECORATIVE ONLY - there is no onClick, no trading
      // logic.
      {
        id: 'actions',
        header: 'Actions',
        // A cell without a row argument: static buttons.
        cell: () => (
          <div className="flex gap-2">
            {/* Buy button (decorative: no onClick). */}
            <Button size="sm" className="bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold">
              Buy
            </Button>
            {/* Sell button (decorative). */}
            <Button size="sm" variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/10">
              Sell
            </Button>
          </div>
        ),
      },
    // End of the columns array.
    ],
    // Dependencies: the column definitions are re-made only if one of these callbacks/values
    // changes (maxVolume changes on every price tick).
    [handleToggleFavorite, generateSparklineData, maxVolume]
  );

  // TABLE INSTANCE: useReactTable gets the data + columns + sorting state. HEADLESS: it returns
  // helpers (getHeaderGroups, getRowModel) used in the render below.
  // Intentionally using TanStack's useReactTable() API which returns functions
  // that are not safely memoizable by the React compiler; this is a known
  // library behavior and is acceptable for this table usage.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    // data = the filtered rows; columns = the config above; state.sorting = controlled sorting
    // state; onSortingChange = setter so clicks update our state.
    data: filteredTokens,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    // getCoreRowModel: basic row model (required). getSortedRowModel: enables client-side sorting
    // of the rows. Sorting is done in the browser on the filtered array.
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // LOADING STATE: first fetch not finished yet -> show a spinner (`animate-spin` is Tailwind's
  // rotating border).
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // RENDER OVERVIEW (JSX):
  //   1. A top bar with cosmetic tabs (Trending / Surge / DEX Screener / Pump Live) and time
  // buttons - they set activeTab/activeTime state only.
  //   2. <TableToolbar .../> - search box, price/volume dropdowns, reset, refresh (refetch), export
  // CSV, favourites toggle; it calls the setters above.
  //   3. The data <table>: header cells come from table.getHeaderGroups(), body rows from
  // table.getRowModel().rows. flexRender runs each column's `header`/`cell`
  //      function. Each <motion.tr> fades in and slides up with a delay of index*0.05 s (a
  // staggered entrance).
  //   KEYWORDS here: flexRender, getHeaderGroups, getRowModel, key={row.id} (stable React keys),
  // framer-motion stagger.
  return (
    // ROOT <div> of the table page; children: the secondary nav bar, the toolbar, then the table
    // card.
    <div>
      {/* Secondary Navigation Bar */}
      {/* SECONDARY NAV BAR: left = category tabs, centre = time-frame buttons, right = icon */}
      {/* buttons. All of these only change local UI state (activeTab / activeTime) or are */}
      {/* static; they do not filter the data. */}
      <div className="border-b border-white/[0.06] bg-[#0a0a0f]">
        <div className="px-4 py-3 flex items-center justify-between">
          {/* Left: Tabs */}
          {/* Tabs: each button calls setActiveTab('...'); the active one is white, the */}
          {/* others dimmed (template-literal className on `activeTab === ...`). */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveTab('trending')}
              className={`text-[15px] font-semibold ${activeTab === 'trending' ? 'text-white' : 'text-white/50 hover:text-white/70'}`}
            >
              Trending
            </button>
            <button
              onClick={() => setActiveTab('surge')}
              className={`text-[15px] ${activeTab === 'surge' ? 'text-white' : 'text-white/50 hover:text-white/70'}`}
            >
              Surge
            </button>
            <button
              onClick={() => setActiveTab('dex')}
              className={`text-[15px] ${activeTab === 'dex' ? 'text-white' : 'text-white/50 hover:text-white/70'}`}
            >
              DEX Screener
            </button>
            <button
              onClick={() => setActiveTab('pump')}
              className="flex items-center gap-1.5 text-[15px] text-white/50 hover:text-white/70"
            >
              Pump Live
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Center: Time Filters */}
          {/* Time buttons built with .map over ['1l','1m','5m','30m','1h']; key = the label; */}
          {/* the active one is blue. */}
          <div className="flex items-center gap-4">
            {['1l', '1m', '5m', '30m', '1h'].map((time) => (
              <button
                key={time}
                onClick={() => setActiveTime(time)}
                className={`text-[13px] font-medium px-2 py-1 rounded ${
                  activeTime === time ? 'text-[#5b8def]' : 'text-white/50 hover:text-white/70'
                }`}
              >
                {time}
              </button>
            ))}
          </div>

          {/* Right: Icons & Buttons */}
          {/* Right side: filter/view icons (static SVG buttons) and the 'Quick Buy' */}
          {/* placeholders (P1/P2/P3) - decorative. */}
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] text-white/70 hover:bg-white/5 rounded">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filter
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <button className="p-1.5 text-white/70 hover:bg-white/5 rounded">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </button>
            <button className="p-1.5 text-white/70 hover:bg-white/5 rounded">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            </button>
            <button className="flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] text-white/70 hover:bg-white/5 rounded">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              1
              <span className="text-[#5b8def]">=</span>
              0
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <span className="text-[13px] text-white/50">Quick Buy</span>
            <span className="text-[13px] text-white/50">0.0</span>
            <div className="flex items-center gap-1 ml-2">
              <button className="px-2 py-1 text-[11px] text-white/70 hover:bg-white/5 rounded border border-white/10">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <button className="px-2 py-1 text-[11px] text-[#5b8def] bg-[#5b8def]/10 rounded">P1</button>
              <button className="px-2 py-1 text-[11px] text-white/50 hover:bg-white/5 rounded">P2</button>
              <button className="px-2 py-1 text-[11px] text-white/50 hover:bg-white/5 rounded">P3</button>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar: search, price/volume filters, reset, refresh (refetch), export CSV and the */}
      {/* favourites toggle - all wired to the state and callbacks above. */}
      <TableToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        priceRange={priceRange}
        volumeRange={volumeRange}
        onPriceRangeChange={setPriceRange}
        onVolumeRangeChange={setVolumeRange}
        onResetFilters={handleResetFilters}
        onRefresh={() => refetch()}
        onExport={handleExport}
        onToggleFavorites={() => setShowFavoritesOnly(!showFavoritesOnly)}
        showFavoritesOnly={showFavoritesOnly}
      />
  {/* TABLE CARD: dark rounded container; the inner div scrolls horizontally on small */}
  {/* screens. */}
  <div className="rounded-xl border border-gray-800 bg-linear-to-br from-gray-900 to-gray-950 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full">
            {/* Header: one <tr> per header group; one <th> per column. flexRender runs the */}
            {/* column's `header` function (the sort button). */}
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-gray-800">
                  {/* One header cell per column. `header.isPlaceholder` is true for grouped */}
                  {/* columns without a label. */}
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-6 py-4 text-left text-sm font-semibold text-gray-400">
                      {/* flexRender(columnDef.header, header.getContext()): render whatever */}
                      {/* the column definition says, passing TanStack's context. */}
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            {/* Body: one animated row per sorted/filtered row model entry. */}
            <tbody>
              {/* table.getRowModel().rows is already filtered (our data) and SORTED */}
              {/* (getSortedRowModel); `index` drives the stagger delay. */}
              {table.getRowModel().rows.map((row, index) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                  className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors cursor-pointer"
                >
                  {/* One <td> per visible cell; flexRender runs the column's `cell` */}
                  {/* function. */}
                  {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-6 py-4">
                            {/* Rendered cell content (heart, name, price+sparkline, 24h %, */}
                            {/* volume bar, market cap, liquidity, buttons). */}
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
