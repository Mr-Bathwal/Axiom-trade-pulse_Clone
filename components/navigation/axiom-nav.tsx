// FILE: components/navigation/axiom-nav.tsx - THE TOP NAVIGATION BAR (logo, section links,
// search/SOL/Deposit/icon buttons)
// KEYWORDS: usePathname (highlight the active link), data-driven links, sticky header (sticky top-0
// z-50), reuse of the UI Button, template-literal conditional classes.
// HONEST NOTES: only '/' (Discover) and '/pulse' exist as pages; the other links (Trackers,
// Perpetuals, Yield, Vision, Portfolio, Rewards) point to routes that are not implemented (they
// would 404) and are never marked active. Search, SOL, Deposit, Star, Bell, Mail, Wallet and
// Profile are visual only (no handlers).
// 'use client': usePathname is a client hook.
'use client';

// usePathname: the current URL path, re-renders this component when the route changes.
import { usePathname } from 'next/navigation';
// Link: client-side navigation.
import Link from 'next/link';
// Lucide icons.
import { Search, Bell, Mail, Star, ChevronDown, User2 } from 'lucide-react';
// Shared Button.
import { Button } from '@/components/ui/button';

// AxiomNav: no props.
export function AxiomNav() {
  // Current path string, e.g. '/pulse'.
  const pathname = usePathname();

  // Link data. `active` is computed per render: exact path match for the two real routes, hard-
  // coded false for the placeholders.
  const navLinks = [
    { href: '/', label: 'Discover', active: pathname === '/' },
    { href: '/pulse', label: 'Pulse', active: pathname === '/pulse' },
    { href: '/trackers', label: 'Trackers', active: false },
    { href: '/perpetuals', label: 'Perpetuals', active: false },
    { href: '/yield', label: 'Yield', active: false },
    { href: '/vision', label: 'Vision', active: false },
    { href: '/portfolio', label: 'Portfolio', active: false },
    { href: '/rewards', label: 'Rewards', active: false },
  ];

  // RENDER: sticky full-width <nav>.
  return (
    <nav className="sticky top-0 z-50 w-full bg-[#0a0a0f] border-b border-white/[0.06]">
      {/* 56px-high row split into a left group and a right group (`justify-between`). */}
      <div className="flex h-14 items-center justify-between px-4">
        {/* Left: Logo & Nav */}
        {/* LEFT: logo + links. */}
        <div className="flex items-center gap-6">
          {/* Logo */}
          {/* Logo: a white square with a rotated black chevron drawn with borders (pure CSS, */}
          {/* no image). Clicking goes home. */}
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="relative h-8 w-8">
              <div className="absolute inset-0 bg-white rounded" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-3 h-3 border-t-[3px] border-l-[3px] border-black" style={{ transform: 'rotate(45deg)' }} />
              </div>
            </div>
          </Link>

          {/* Navigation Links */}
          {/* Link row. */}
          <div className="flex items-center gap-1">
            {/* One <Link> per entry; the active one is blue with a tinted background, the */}
            {/* others dim with a hover effect. */}
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`
                  px-3 h-8 flex items-center text-[13px] font-medium rounded transition-colors
                  ${
                    link.active
                      ? 'text-[#5b8def] bg-[#5b8def]/10'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }
                `}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Right: Actions */}
        {/* RIGHT: action cluster. */}
        <div className="flex items-center gap-2">
          {/* Search Icon */}
          {/* Search (icon button). */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 hover:bg-white/10 text-white/70"
          >
            <Search className="h-[18px] w-[18px]" />
          </Button>

          {/* SOL Dropdown */}
          {/* SOL network selector look-alike (three green dots, 'SOL', a chevron). */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5 hover:bg-white/10 text-white font-medium"
          >
            <div className="flex items-center gap-1">
              <div className="h-1 w-1 rounded-full bg-emerald-500" />
              <div className="h-1 w-1 rounded-full bg-emerald-500" />
              <div className="h-1 w-1 rounded-full bg-emerald-500" />
            </div>
            <span className="text-[13px]">SOL</span>
            <ChevronDown className="h-3.5 w-3.5 text-white/50" />
          </Button>

          {/* Deposit Button */}
          {/* Deposit: the primary call-to-action (blue pill). */}
          <Button
            size="sm"
            className="h-8 px-4 bg-[#5b8def] hover:bg-[#4a7de8] text-white text-[13px] font-semibold rounded-lg"
          >
            Deposit
          </Button>

          {/* Star Icon */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 hover:bg-white/10 text-white/70"
          >
            <Star className="h-[18px] w-[18px]" />
          </Button>

          {/* Bell Icon */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 hover:bg-white/10 text-white/70"
          >
            <Bell className="h-[18px] w-[18px]" />
          </Button>

          {/* Mail with Badge */}
          {/* Mail with an unread-count badge pinned to its corner (`absolute -top/-right`); */}
          {/* the '0' is static. */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 relative hover:bg-white/10 text-white/70"
          >
            <Mail className="h-[18px] w-[18px]" />
            <div className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-white/10 rounded text-[10px] font-medium text-white flex items-center justify-center">
              0
            </div>
          </Button>

          {/* Wallet with Badge */}
          {/* Wallet chip: a gradient circle, a balance of 0 and a chevron. */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2 hover:bg-white/10 text-white/70"
          >
            <div className="h-[18px] w-[18px] rounded-full bg-gradient-to-br from-cyan-400 to-blue-500" />
            <span className="text-[13px] font-medium">0</span>
            <ChevronDown className="h-3.5 w-3.5 text-white/50" />
          </Button>

          {/* User Profile */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 hover:bg-white/10 text-white/70"
          >
            <User2 className="h-[18px] w-[18px]" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
