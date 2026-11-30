// FILE: lib/utils.ts - SHARED HELPERS: cn() (class merging) and three number formatters used by the
// table, cards and modal.
// clsx: build a class string from conditions; tailwind-merge: resolve conflicting Tailwind classes
// (last wins).
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// cn(): the standard shadcn/ui helper.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// formatPrice: more decimals for smaller prices (< $0.01 -> 6 dp, < $1 -> 4 dp, else 2 dp) so tiny
// meme-coin prices stay readable.
export function formatPrice(price: number): string {
  if (price < 0.01) {
    return `$${price.toFixed(6)}`;
  } else if (price < 1) {
    return `$${price.toFixed(4)}`;
  } else {
    return `$${price.toFixed(2)}`;
  }
}

// formatPercentage: always shows a sign for positives ('+5.23%') and 2 decimals.
export function formatPercentage(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

// formatNumber: compact big numbers with B / M / K suffixes and 2 decimals (1e9 -> '1.00B').
export function formatNumber(num: number): string {
  if (num >= 1e9) {
    return `${(num / 1e9).toFixed(2)}B`;
  } else if (num >= 1e6) {
    return `${(num / 1e6).toFixed(2)}M`;
  } else if (num >= 1e3) {
    return `${(num / 1e3).toFixed(2)}K`;
  } else {
    return num.toFixed(2);
  }
}
