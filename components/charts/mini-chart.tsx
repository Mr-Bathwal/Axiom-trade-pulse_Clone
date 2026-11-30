// =====================================================================================
// FILE: components/charts/mini-chart.tsx  -  A TINY AREA CHART USING TRADINGVIEW'S "lightweight-
// charts" (imperative canvas library)
// =====================================================================================
// KEYWORDS: wrapping an IMPERATIVE library in React (create in an effect, store in refs, remove in
// cleanup), refs instead of state for the chart/series objects, create ONCE then only update data,
// requestAnimationFrame + setTimeout to wait until the container has a size, live append
// (series.update) vs full replace (series.setData).
// HONEST NOTE: not mounted by the current pages (the table uses the plain SVG SparklineChart
// instead).
// WHY an effect + refs (cross-Q): the chart lives on a canvas outside React's virtual DOM; React
// must only create/destroy it, never re-render it.
// 'use client': canvas + DOM measurement.
'use client';

// useEffect/useRef to manage the imperative chart's lifetime.
import { useEffect, useRef } from 'react';
// lightweight-charts API: createChart plus types (the chart handle and the data-point shape).
import { createChart, ColorType, IChartApi, LineData } from 'lightweight-charts';

// Props: the series, a fixed pixel size, whether the trend is up (green) or down (red) and a flag
// for incremental live updates.
interface MiniChartProps {
  data: { time: string; value: number }[];
  width?: number;
  height?: number;
  isPositive?: boolean;
  enableLiveUpdates?: boolean;
}

export function MiniChart({ 
  data, 
  width = 200, 
  height = 80, 
  isPositive = true,
  enableLiveUpdates = false 
}: MiniChartProps) {
  // Ref to the DOM node that will hold the chart canvas.
  const chartContainerRef = useRef<HTMLDivElement>(null);
  // Ref to the chart instance (null until created).
  const chartRef = useRef<IChartApi | null>(null);
  // Ref to the area series (typed any: the library's overloads for addSeries are awkward in this
  // version).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const seriesRef = useRef<any>(null);
  // How many points have already been sent to the series (to append only the new ones).
  const lastDataLengthRef = useRef(0);

  // EFFECT A - create the chart ONCE on mount.
  // Create chart ONCE on mount
  useEffect(() => {
    // Need the container.
    if (!chartContainerRef.current) return;
    // Already created -> do nothing (guards StrictMode's double effect run).
    if (chartRef.current) return; // Already created
    // Need a size.
    if (!width || !height) return;

    // `mounted` flips false on cleanup so a delayed callback can bail out.
    let mounted = true;
    let chartCreated = false;

    // WHY rAF + timeout (cross-Q): the container must be attached AND measured before createChart,
    // otherwise the canvas is 0x0; waiting a frame plus 100 ms is a pragmatic stability trick.
    // Use requestAnimationFrame + setTimeout for better timing
    const rafId = requestAnimationFrame(() => {
      const timeoutId = setTimeout(() => {
        if (!mounted || !chartContainerRef.current || chartCreated) return;

        try {
          // Final check: ensure container is in the DOM and has dimensions
          // Measure the container; skip creation if it has no size yet.
          const rect = chartContainerRef.current.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) {
            return; // Skip if container has no dimensions
          }

          // Create the chart with everything decorative switched off: transparent background, no
          // grid, no crosshair, no axes, no scroll/zoom (it is a sparkline).
          const chart = createChart(chartContainerRef.current, {
            width,
            height,
            layout: {
              background: { type: ColorType.Solid, color: 'transparent' },
              textColor: 'transparent',
            },
            grid: {
              vertLines: { visible: false },
              horzLines: { visible: false },
            },
            crosshair: {
              vertLine: { visible: false },
              horzLine: { visible: false },
            },
            rightPriceScale: { visible: false },
            leftPriceScale: { visible: false },
            timeScale: { visible: false },
            handleScroll: false,
            handleScale: false,
          });

          // Add an Area series (a line with a gradient fill underneath) coloured by `isPositive`.
          // Create area series with proper RGBA colors
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const areaSeries = chart.addSeries('Area' as any, {
            topColor: isPositive ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)',
            bottomColor: 'rgba(0, 0, 0, 0)',
            lineColor: isPositive ? 'rgb(16, 185, 129)' : 'rgb(239, 68, 68)',
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: false,
          });

          // Remember the chart and series for later updates.
          chartRef.current = chart;
          seriesRef.current = areaSeries;
          chartCreated = true;
        // Creation can throw if the DOM is not ready; ignore and skip.
        } catch {
          // Silently skip if creation fails (DOM not ready)
        }
      }, 100); // Increased delay for better stability

      return () => clearTimeout(timeoutId);
    });

    // CLEANUP: stop the delayed callbacks and remove the chart (frees the canvas and listeners).
    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      
      if (chartRef.current) {
        try {
          chartRef.current.remove();
        } catch {
          // Silently ignore cleanup errors
        }
      }
      
      chartRef.current = null;
      seriesRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount, ignore width/height/isPositive changes to prevent recreation
  
  // EFFECT B - push data into the existing series; never recreate the chart.
  // Update data only - never recreate chart
  useEffect(() => {
    // Nothing to do without a series or data.
    if (!seriesRef.current || !data || data.length === 0) return;
    
    // Defensive filter: keep only well-formed points (time present, value a real number).
    const validData = data.filter(d => d && d.time && typeof d.value === 'number' && !isNaN(d.value));
    if (validData.length === 0) return;

    try {
      // LIVE MODE: only append the points the series has not seen yet via series.update().
      if (enableLiveUpdates && validData.length > lastDataLengthRef.current) {
        // Smooth live update - append new points only
        const newPoints = validData.slice(lastDataLengthRef.current);
        newPoints.forEach((point) => {
          seriesRef.current?.update(point as LineData);
        });
        lastDataLengthRef.current = validData.length;
      // FULL MODE: replace all data and fit the visible range to the content.
      } else {
        // Initial load or full refresh
        seriesRef.current.setData(validData);
        chartRef.current?.timeScale().fitContent();
        lastDataLengthRef.current = validData.length;
      }
    } catch (error) {
      console.error('MiniChart data update error:', error);
    }
  }, [data, enableLiveUpdates]);

  // RENDER: just a sized <div>; the library paints into it.
  return (
    <div 
      ref={chartContainerRef} 
      className="relative"
      style={{ 
        width: `${width}px`, 
        height: `${height}px`,
        minWidth: `${width}px`,
        minHeight: `${height}px`
      }}
    />
  );
}
