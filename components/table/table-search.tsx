// FILE: components/table/table-search.tsx - THE SEARCH BOX (controlled input with a magnifier
// icon). KEYWORDS: controlled component, value + onChange passed from the parent, absolute-
// positioned icon inside a relative wrapper. NOTE: no debounce - it filters on every keystroke.
// 'use client'.
'use client';

// Shared Input and the search icon.
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

// Props: the text and a callback taking the NEW string (not the event), so the parent never touches
// DOM events.
interface TableSearchProps {
  value: string;
  onChange: (value: string) => void;
}

// TableSearch.
export function TableSearch({ value, onChange }: TableSearchProps) {
  // RENDER: relative wrapper so the icon can be absolutely placed.
  return (
    <div className="relative w-full max-w-md">
      {/* Magnifier, vertically centred inside the input's left padding. */}
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
      {/* Controlled input: value from the parent, onChange unwraps e.target.value and calls */}
      {/* onChange(text). */}
      <Input
        type="text"
        placeholder="Search tokens..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/40 focus-visible:ring-white/20"
      />
    </div>
  );
}
