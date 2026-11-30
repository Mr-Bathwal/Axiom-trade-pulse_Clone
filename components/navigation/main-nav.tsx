// FILE: components/navigation/main-nav.tsx - AN ALTERNATIVE (OLDER) NAV BAR: logo, 'Table' and
// 'Pulse' links, a Connect Wallet button. HONEST NOTE: NOT used - the root layout mounts AxiomNav
// instead. KEYWORDS: usePathname active-link styling, sticky + backdrop-blur, template-literal
// classes.
// 'use client'.
'use client';

// Link + usePathname for client-side navigation and active detection.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

// MainNav.
export function MainNav() {
  // Current path.
  const pathname = usePathname();

  // RENDER: sticky translucent bar.
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl">
      <div className="container mx-auto px-4">
        {/* Row: logo | links | wallet button. */}
        <div className="flex h-16 items-center justify-between">
          {/* Logo: gradient square with a lightning icon and gradient text. */}
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 text-transparent bg-clip-text">
              Axiom Trade
            </span>
          </Link>

          {/* Two links; the active one gets a lighter background and white text. */}
          {/* Navigation Links */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors ${
                pathname === '/'
                  ? 'text-white bg-white/10 px-3 py-2 rounded-lg'
                  : 'text-white/60 hover:text-white px-3 py-2'
              }`}
            >
              Table
            </Link>
            <Link
              href="/pulse"
              className={`text-sm font-medium transition-colors ${
                pathname === '/pulse'
                  ? 'text-white bg-white/10 px-3 py-2 rounded-lg'
                  : 'text-white/60 hover:text-white px-3 py-2'
              }`}
            >
              Pulse
            </Link>
          </div>

          {/* Wallet button (decorative: no handler). */}
          {/* Connect Wallet Button */}
          <Button
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
          >
            Connect Wallet
          </Button>
        </div>
      </div>
    </nav>
  );
}
