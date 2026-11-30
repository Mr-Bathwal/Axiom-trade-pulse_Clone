// =====================================================================================
// FILE: components/charts/price-chart.tsx  -  THE FULL-SIZE PRICE CHART (lightweight-charts area
// series with axes, grid, crosshair, resize handling)
// =====================================================================================
// KEYWORDS: imperative chart in an effect, cleanup with chart.remove(), window resize listener,
// crosshair options, area-series colours from `isPositive`, two effects: (1) create/replace the
// chart, (2) stream new points.
// HONEST NOTES: effect 1 depends on [width, height, isPositive, data], so ANY data change tears the
// chart down and rebuilds it (the incremental path in effect 2 is therefore partly redundant); and
// the component is not mounted by the current pages.
// 'use client'.
'use client';

// Effect + ref hooks.
import { useEffect, useRef } from 'react';
// lightweight-charts: the factory and the types.
import { createChart, ColorType, IChartApi, ISeriesApi, LineData } from 'lightweight-charts';

// Props: data series, size, colour direction and a live-update flag.
interface PriceChartProps {
  data: { time: string; value: number }[];
  width?: number;
  height?: number;
  isPositive?: boolean;
  enableLiveUpdates?: boolean; // Enable smooth real-time updates
}

export function PriceChart({ 
  data, 
  width = 600, 
  height = 300, 
  isPositive = true,
  enableLiveUpdates = false 
}: PriceChartProps) {
  // Container div ref.
  const chartContainerRef = useRef<HTMLDivElement>(null);
  // Chart handle ref.
  const chartRef = useRef<IChartApi | null>(null);
  // Area series ref.
  const seriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  // Count of points already drawn (for the append path).
  const lastDataLengthRef = useRef<number>(0);

  // EFFECT 1: build the chart.
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create the chart with theme options: transparent background, faint grid, dotted crosshair
    // (style 3 = dotted), muted axis colours, visible time on the x axis.
    // Create chart
    const chart = createChart(chartContainerRef.current, {
      width,
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#ffffff40',
      },
      grid: {
        vertLines: { color: '#ffffff08' },
        horzLines: { color: '#ffffff08' },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#ffffff20',
          width: 1,
          style: 3,
        },
        horzLine: {
          color: '#ffffff20',
          width: 1,
          style: 3,
        },
      },
      rightPriceScale: {
        borderColor: '#ffffff10',
        textColor: '#ffffff60',
      },
      timeScale: {
        borderColor: '#ffffff10',
        timeVisible: true,
      },
    });

    // Create the area series; the cast to any works around version-specific typings.
    // Create area series
    // Use addSeries and allow a local explicit-any cast; lightweight-charts typings
    // for this call are restrictive for the library version in package.json.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const areaSeries = chart.addSeries('Area' as any, {
      topColor: isPositive ? '#10b98140' : '#ef444440',
      bottomColor: 'transparent',
      lineColor: isPositive ? '#10b981' : '#ef4444',
      lineWidth: 2,
    });

  // Store handles for the second effect.
  chartRef.current = chart;
  seriesRef.current = areaSeries as unknown as ISeriesApi<'Area'>;

    // Draw the initial data and fit it to the view.
    // Set data
    if (data.length > 0) {
      areaSeries.setData(data);
      chart.timeScale().fitContent();
    }

    // Resize handling: update the chart width when the window changes.
    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    // Register the listener...
    window.addEventListener('resize', handleResize);

    // ...and in the cleanup remove it AND destroy the chart so nothing leaks.
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [width, height, isPositive, data]);

  // EFFECT 2: stream data.
  useEffect(() => {
    // Bail out when there is no series or data.
    if (!seriesRef.current || !data || data.length === 0) return;

    // Live mode: append only the points not yet drawn (series.update).
    if (enableLiveUpdates && data.length > lastDataLengthRef.current) {
      // Append only the new data points for smooth live updates
      const newDataPoints = data.slice(lastDataLengthRef.current);
      newDataPoints.forEach((point) => {
        seriesRef.current?.update(point as LineData);
      });
      lastDataLengthRef.current = data.length;
    // Otherwise replace everything and refit.
    } else {
      // Replace all data (initial load or full refresh)
      seriesRef.current.setData(data);
      chartRef.current?.timeScale().fitContent();
      lastDataLengthRef.current = data.length;
    }
  }, [data, enableLiveUpdates]);

  // RENDER: a full-width <div> that the chart paints into.
  return <div ref={chartContainerRef} className="w-full" />;
}
