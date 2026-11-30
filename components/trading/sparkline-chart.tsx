// =====================================================================================
// FILE: components/trading/sparkline-chart.tsx  -  TINY INLINE SVG LINE CHART (used in the Price
// column of the home table)
// =====================================================================================
// KEYWORDS: hand-written SVG (no chart library), <polyline> + <polygon> fill, coordinate mapping
// (normalise value -> y), useMemo,
//           viewBox, preserveAspectRatio='none', linearGradient fill.
// ALGORITHM: x = index / (n - 1) * width ; y = height - (value - min) / (max - min) * height  (y is
// flipped because SVG's y axis points DOWN).
// HONEST NOTE: the data fed in is 20 MOCK points generated around the current price (see
// generateSparklineData in trading-table.tsx),
// not real history. The lightweight-charts components in components/charts/ are the heavier chart
// option and are not mounted on the pages.
// 'use client': uses a hook (useMemo).
'use client';

// useMemo caches the computed polyline string.
import { useMemo } from 'react';

// Props: `data` is an array of numbers; the rest are optional with defaults (size 80x30, green when
// isPositive).
interface SparklineChartProps {
  data: number[];
  width?: number;
  height?: number;
  className?: string;
  isPositive?: boolean;
}

// Destructuring with default values for the optional props.
export function SparklineChart({ 
  data, 
  width = 80, 
  height = 30, 
  className = '',
  isPositive = true 
}: SparklineChartProps) {
  // Compute the SVG `points` string only when data/width/height change (useMemo).
  const { points } = useMemo(() => {
    // No data -> empty string (the component returns null below anyway).
    if (data.length === 0) {
      return { points: '', min: 0, max: 0 };
    }

  // min and max of the series (spread into Math.min / Math.max).
  const min = Math.min(...data);
  const max = Math.max(...data);
  // range = max - min; `|| 1` avoids division by zero when every value is equal (a flat line).
  const range = max - min || 1;

    // Map each value to 'x,y' text and join with spaces - exactly the format <polyline points=...>
    // expects.
    const points = data
      .map((value, index) => {
        // x: spread the points evenly from 0 to width.
        const x = (index / (data.length - 1)) * width;
        // y: scale the value between min..max to 0..height, then flip because SVG y grows
        // downwards.
        const y = height - ((value - min) / range) * height;
        return `${x},${y}`;
      })
      .join(' ');

    // Only `points` is used by the component.
    return { points };
  // Dependencies of the memo.
  }, [data, width, height]);

  // Guard clause: nothing to draw.
  if (data.length === 0) {
    return null;
  }

  // Colour: green for an up move, red for a down move.
  const color = isPositive ? '#10b981' : '#ef4444';

  // RENDER: an <svg> sized by props; viewBox makes the drawing scale to whatever size is given;
  // preserveAspectRatio='none' stretches to fill the box.
  //   - <defs><linearGradient>: a vertical gradient (colour -> transparent) used for the area under
  // the line. NOTE: the id is the same for every sparkline of the same colour (duplicate ids in the
  // DOM) - it works because all definitions are identical.
  //   - <polygon>: the filled area (the line's points plus two bottom corners close the shape).
  //   - <polyline>: the line itself, no fill, rounded joints.
  return (
    <svg
      width={width}
      height={height}
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={`gradient-${isPositive ? 'green' : 'red'}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {/* Fill area */}
      <polygon
        points={`0,${height} ${points} ${width},${height}`}
        fill={`url(#gradient-${isPositive ? 'green' : 'red'})`}
      />
      
      {/* Line */}
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
