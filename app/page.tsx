// FILE: app/page.tsx - the HOME route '/'. Next.js App Router: a file named page.tsx inside app/ IS
// the page for that URL. It just renders <TradingTable />.
// 'use client': marks this page a Client Component (the table below is fully client-side: hooks,
// Redux, React Query).
'use client';

// The main data table (all the logic lives there).
import { TradingTable } from '@/components/table/trading-table';

// Default export = the page component. `main` landmark with a full-height dark background.
export default function Home() {
  return (
    <main className="min-h-screen bg-[#0a0a0f]">
      <TradingTable />
    </main>
  );
}
