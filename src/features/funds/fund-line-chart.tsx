"use client";

import { LineChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { useEffect, useRef } from "react";

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

export function FundLineChart({
  ariaLabel,
  series,
}: {
  ariaLabel: string;
  series: Array<{ data: Array<[string, number]>; name: string }>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isWindows = document.documentElement.dataset.platform === "windows";
    const chart = echarts.init(container, undefined, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      renderer: "canvas",
    });
    chart.setOption({
      animationDuration: reduceMotion || isWindows ? 0 : 240,
      grid: { bottom: 28, containLabel: true, left: 8, right: 12, top: 24 },
      legend: { bottom: 0, textStyle: { color: "#737373" } },
      series: series.map((item, index) => ({
        areaStyle: index === 0 ? { color: "rgba(42, 110, 76, 0.10)" } : undefined,
        data: item.data,
        emphasis: { focus: "series" },
        name: item.name,
        showSymbol: false,
        smooth: 0.18,
        type: "line",
      })),
      tooltip: { trigger: "axis" },
      xAxis: { axisLabel: { color: "#737373" }, boundaryGap: false, type: "category" },
      yAxis: { axisLabel: { color: "#737373" }, scale: true, type: "value" },
    });
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => chart.resize());
    });
    observer.observe(container);

    return () => {
      window.cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      chart.dispose();
    };
  }, [series]);

  return <div aria-label={ariaLabel} className="h-72 w-full" ref={containerRef} role="img" />;
}
