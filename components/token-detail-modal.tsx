// =====================================================================================
// FILE: components/token-detail-modal.tsx  -  A "TOKEN DETAILS" DIALOG (price, stats, tabs, copy /
// share / favourite)
// =====================================================================================
// KEYWORDS: Radix-style Dialog primitive (accessible modal: focus trap, Escape, aria), controlled
// component (isOpen / onClose / token props), early return for a null token, Clipboard API, Web
// Share API with a clipboard fallback, Tabs, small helper component (InfoRow).
// HONEST NOTES: (1) this component is NOT mounted by any page in this repo - it is an unused/ready-
// to-wire component. (2) The 'Chart' tab is a placeholder ('waiting for live data'), despite the
// header comment about lazy-loaded charts. (3) 'Last updated' shows the time of the RENDER (new
// Date()), not the time of the data. (4) The explorer button opens Etherscan with `token.id`, but
// ids here are list positions / Solana-style tokens, so that link is illustrative only.
// WHY a modal for details (cross-Q): keeps the table context visible behind it and lets the same
// Token object (already in Redux) be shown in more detail without a new route.
/**
 * Token Detail Modal Component
 * 
 * Displays comprehensive token information in a modal dialog.
 * Includes price charts, market stats, trading actions, and social links.
 * 
 * @usage
 * ```tsx
 * <TokenDetailModal 
 *   token={selectedToken} 
 *   isOpen={isOpen} 
 *   onClose={() => setIsOpen(false)} 
 * />
 * ```
 * 
 * @implements Modal pattern with Radix UI Dialog primitive
 * @performance Lazy loads chart data only when modal is opened
 */

// 'use client': state + clipboard / share APIs + the dialog primitive need the browser.
'use client';

// The shared Token type (symbol, name, price, change, volume, market cap, liquidity, holders, logo,
// category, isFavorite).
import { Token } from '@/store/tokensSlice';
// Display formatters ($ price, +x.xx %, compact numbers like 1.2M).
import { formatPrice, formatPercentage, formatNumber } from '@/lib/utils';
// Dialog building blocks from our UI kit (wrapping Radix Dialog): root, content panel, header,
// title and description. WHY a primitive (cross-Q): focus trapping, Escape-to-close, scroll lock
// and ARIA roles for free.
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// Button, Badge and Tabs from the UI kit; next/image for the logo; Lucide icons for the stats;
// useState for the local UI state.
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Image from 'next/image';
import {
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Copy,
  Heart,
  Share2,
  BarChart3,
  Users,
  Droplets,
  Clock,
  Activity,
} from 'lucide-react';
import { useState } from 'react';

// Props contract: which token (null = none selected), whether it is open, and callbacks. The
// component owns NO open/closed state - the parent does (a 'controlled' dialog).
interface TokenDetailModalProps {
  /** The token to display details for */
  token: Token | null;
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Optional callback when user favorites the token */
  onToggleFavorite?: (tokenId: string) => void;
}

/**
 * TokenDetailModal Component
 * 
 * Full-featured modal dialog displaying comprehensive token information
 * including real-time price data, charts, stats, and trading actions.
 */
// TokenDetailModal.
export function TokenDetailModal({
  token,
  isOpen,
  onClose,
  onToggleFavorite,
}: TokenDetailModalProps) {
  // activeTab: which tab is showing (Overview / Chart / Info).
  const [activeTab, setActiveTab] = useState('overview');
  // copied: shows 'Copied!' briefly after the address is copied.
  const [copied, setCopied] = useState(false);

  // EARLY RETURN after the hooks: with no token there is nothing to render. (Hooks must be called
  // BEFORE this return so their order never changes between renders.)
  // Handle null token case
  if (!token) return null;

  // Sign of the 24h change: drives badge variants and the trend arrow.
  const isPositive = token.priceChange24h >= 0;

  /**
   * Copy token address to clipboard
   */
  // handleCopyAddress: copy the token id to the clipboard.
  const handleCopyAddress = async () => {
    try {
      // navigator.clipboard.writeText returns a Promise (requires HTTPS or localhost).
      await navigator.clipboard.writeText(token.id);
      setCopied(true);
      // Reset the 'Copied!' label after 2 s.
      setTimeout(() => setCopied(false), 2000);
    // Clipboard can be blocked; log and carry on.
    } catch (err) {
      console.error('Failed to copy address:', err);
    }
  };

  /**
   * Handle share action
   */
  // handleShare: use the native Web Share sheet where it exists (mostly mobile).
  const handleShare = async () => {
    // The share payload: title, text with the current price, and the page URL.
    const shareData = {
      title: `${token.name} (${token.symbol})`,
      text: `Check out ${token.name} on Axiom Trade - Current price: ${formatPrice(token.price)}`,
      url: window.location.href,
    };

    try {
      // Feature-detect `navigator.share`...
      if (navigator.share) {
        await navigator.share(shareData);
      // ...otherwise fall back to copying the text + link to the clipboard and telling the user.
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(
          `${shareData.text}\n${shareData.url}`
        );
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  // RENDER: Dialog (controlled by isOpen; onOpenChange fires when the user presses Escape or clicks
  // outside) > DialogContent > header, price section, tabs.
  return (
    // Dialog root: `open={isOpen}`, `onOpenChange={onClose}`.
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* Content panel: max width, scrolls internally if taller than 90% of the viewport. */}
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0f0f14] border-white/10">
        {/* Header with the token identity and the action buttons. */}
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {/* Token Logo */}
              {/* Logo, or gradient initials when there is no logo. */}
              {token.logo ? (
                <Image
                  src={token.logo}
                  alt={token.symbol}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-full"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                  {token.symbol.slice(0, 2)}
                </div>
              )}

              {/* Token Name & Symbol */}
              {/* Name + symbol badge + shortened id with a copy button. */}
              <div>
                {/* DialogTitle (also the accessible name of the dialog). */}
                <DialogTitle className="text-2xl font-bold text-white flex items-center gap-2">
                  {token.name}
                  <Badge variant={isPositive ? 'default' : 'destructive'}>
                    {token.symbol}
                  </Badge>
                </DialogTitle>
                {/* DialogDescription (the accessible description): shortened id like */}
                {/* 'abc123...f9e2' and the copy control. */}
                <DialogDescription className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-white/50 font-mono">
                    {token.id.slice(0, 6)}...{token.id.slice(-4)}
                  </span>
                  <button
                    onClick={handleCopyAddress}
                    className="text-white/50 hover:text-white/70 transition-colors"
                    title="Copy address"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {/* 'Copied!' confirmation. */}
                  {copied && (
                    <span className="text-xs text-green-500">Copied!</span>
                  )}
                </DialogDescription>
              </div>
            </div>

            {/* Action Buttons */}
            {/* Action buttons: favourite (optional callback via `?.()`), share, open */}
            {/* explorer. */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleFavorite?.(token.id)}
                title="Add to favorites"
              >
                {/* Heart fills pink when the token is a favourite. */}
                <Heart
                  className={`w-4 h-4 ${
                    token.isFavorite ? 'fill-pink-500 text-pink-500' : ''
                  }`}
                />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                title="Share token"
              >
                <Share2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  window.open(`https://etherscan.io/token/${token.id}`, '_blank')
                }
                title="View on Etherscan"
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Price Section */}
        {/* PRICE SECTION: big price, change badge, 'last updated', then four stat cards. */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          {/* Price row. */}
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-white font-mono">
              {formatPrice(token.price)}
            </span>
            {/* 24h change badge with a trend arrow. */}
            <Badge
              variant={isPositive ? 'default' : 'destructive'}
              className="text-base px-3 py-1"
            >
              <span className="flex items-center gap-1">
                {isPositive ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {formatPercentage(token.priceChange24h)}
              </span>
            </Badge>
            {/* Time of the last render (not data freshness). */}
            <span className="text-sm text-white/50 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last updated: {new Date().toLocaleTimeString()}
            </span>
          </div>

          {/* Quick Stats Grid */}
          {/* Stats grid: Market Cap, Volume, Liquidity, Holders (each icon + label + */}
          {/* formatted value). */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-[#0a0a0f] rounded-lg p-3 border border-white/5">
              <div className="flex items-center gap-2 text-white/50 text-xs mb-1">
                <BarChart3 className="w-3 h-3" />
                Market Cap
              </div>
              <div className="text-lg font-semibold text-white font-mono">
                ${formatNumber(token.marketCap)}
              </div>
            </div>

            <div className="bg-[#0a0a0f] rounded-lg p-3 border border-white/5">
              <div className="flex items-center gap-2 text-white/50 text-xs mb-1">
                <Activity className="w-3 h-3" />
                Volume 24h
              </div>
              <div className="text-lg font-semibold text-white font-mono">
                ${formatNumber(token.volume24h)}
              </div>
            </div>

            <div className="bg-[#0a0a0f] rounded-lg p-3 border border-white/5">
              <div className="flex items-center gap-2 text-white/50 text-xs mb-1">
                <Droplets className="w-3 h-3" />
                Liquidity
              </div>
              <div className="text-lg font-semibold text-white font-mono">
                ${formatNumber(token.liquidity)}
              </div>
            </div>

            <div className="bg-[#0a0a0f] rounded-lg p-3 border border-white/5">
              <div className="flex items-center gap-2 text-white/50 text-xs mb-1">
                <Users className="w-3 h-3" />
                Holders
              </div>
              <div className="text-lg font-semibold text-white font-mono">
                {token.holders ? formatNumber(token.holders) : 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Section */}
        {/* TABS: controlled by `activeTab`. */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          {/* Tab triggers (Overview / Chart / Info). */}
          <TabsList className="grid grid-cols-3 w-full bg-[#0a0a0f]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="info">Info</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          {/* OVERVIEW tab: a generated sentence about the token plus Buy/Sell buttons */}
          {/* (decorative - no handlers). */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="bg-[#0a0a0f] rounded-lg p-4 border border-white/5">
              <h3 className="text-sm font-semibold text-white mb-3">
                About {token.name}
              </h3>
              <p className="text-sm text-white/70 leading-relaxed">
                {token.name} ({token.symbol}) is a cryptocurrency token with a
                current market cap of ${formatNumber(token.marketCap)}. The token
                has experienced a {formatPercentage(Math.abs(token.priceChange24h))}{' '}
                {isPositive ? 'increase' : 'decrease'} in the last 24 hours.
              </p>
            </div>

            {/* Trading Actions */}
            <div className="flex gap-3">
              <Button className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold">
                Buy {token.symbol}
              </Button>
              <Button
                variant="outline"
                className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                Sell {token.symbol}
              </Button>
            </div>
          </TabsContent>

          {/* Chart Tab */}
          {/* CHART tab: placeholder text only. */}
          <TabsContent value="chart" className="mt-4">
            <div className="bg-[#0a0a0f] rounded-lg p-4 border border-white/5">
              <div className="text-center py-12 text-white/50">
                <p className="mb-2">Price Chart</p>
                <p className="text-sm">Chart integration ready - waiting for live data</p>
              </div>
            </div>
          </TabsContent>

          {/* Info Tab */}
          {/* INFO tab: a list of InfoRow key/value rows. */}
          <TabsContent value="info" className="space-y-3 mt-4">
            <div className="bg-[#0a0a0f] rounded-lg p-4 border border-white/5">
              <div className="space-y-3">
                {/* The first row is copyable; the 24h change row is colour-coded. */}
                <InfoRow label="Contract Address" value={token.id} copyable />
                <InfoRow label="Token Name" value={token.name} />
                <InfoRow label="Symbol" value={token.symbol} />
                <InfoRow
                  label="Current Price"
                  value={formatPrice(token.price)}
                />
                <InfoRow
                  label="24h Change"
                  value={formatPercentage(token.priceChange24h)}
                  colorCode
                />
                <InfoRow
                  label="Market Cap"
                  value={`$${formatNumber(token.marketCap)}`}
                />
                <InfoRow
                  label="24h Volume"
                  value={`$${formatNumber(token.volume24h)}`}
                />
                <InfoRow
                  label="Liquidity"
                  value={`$${formatNumber(token.liquidity)}`}
                />
                <InfoRow
                  label="Holders"
                  value={token.holders ? formatNumber(token.holders) : 'N/A'}
                />
                <InfoRow label="Category" value={token.category || 'N/A'} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// InfoRow: one 'label ... value' row, optionally copyable and colour-coded.
/**
 * InfoRow Component
 * 
 * Displays a key-value pair with optional copy functionality
 */
function InfoRow({
  label,
  value,
  copyable = false,
  colorCode = false,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  colorCode?: boolean;
}) {
  // copied flag for this row's copy button.
  const [copied, setCopied] = useState(false);

  // Copy this row's value.
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Colour rule for the 24h row: green if the text has '+' (or no '-'), otherwise red. (String-
  // based sign detection is a shortcut.)
  const isPositive = value.includes('+') || (!value.includes('-') && colorCode);

  // RENDER: label on the left, value (+ optional copy button) on the right.
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      {/* Label. */}
      <span className="text-sm text-white/50">{label}</span>
      {/* Value + copy control. */}
      <div className="flex items-center gap-2">
        <span
          className={`text-sm font-mono ${
            colorCode
              ? isPositive
                ? 'text-green-500'
                : 'text-red-500'
              : 'text-white'
          }`}
        >
          {value}
        </span>
        {/* Copy button with a tick once copied (only when `copyable`). */}
        {copyable && (
          <button
            onClick={handleCopy}
            className="text-white/50 hover:text-white/70 transition-colors"
            title="Copy"
          >
            <Copy className="w-3 h-3" />
            {copied && <span className="text-xs text-green-500 ml-1">✓</span>}
          </button>
        )}
      </div>
    </div>
  );
}
