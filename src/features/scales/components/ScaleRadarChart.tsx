import {
  Chart,
  Filler,
  Legend,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import { useEffect, useRef } from 'react';
import type { ScaleRadarConfig } from '../types';

Chart.register(RadarController, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

interface ScaleRadarChartProps {
  config: ScaleRadarConfig;
  ariaLabel: string;
  onReady: (config: ScaleRadarConfig) => void;
}

function cssColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export default function ScaleRadarChart({ config, ariaLabel, onReady }: ScaleRadarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const buildChart = (animate = false) => {
      if (cancelled) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }

      const max = Number(config.max) || 5;
      const family = cssColor('--font-ui', 'sans-serif');
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const accent = cssColor('--scale-accent', dark ? '#91add3' : '#3e5a80');
      const ink = cssColor('--scale-ink', dark ? '#e6edf5' : '#263447');
      const line = cssColor('--scale-line', dark ? '#56677b' : '#dde5ee');

      chartRef.current = new Chart(ctx, {
        type: 'radar',
        plugins: [
          {
            id: 'reportReady',
            afterRender: () => {
              if (!cancelled) onReady(config);
            },
          },
        ],
        data: {
          labels: config.labels,
          datasets: [
            {
              label: config.datasetLabel,
              data: config.values.map((v) => Number(v) || 0),
              backgroundColor: dark ? 'rgba(145, 173, 211, 0.22)' : 'rgba(62, 90, 128, 0.18)',
              borderColor: accent,
              pointBackgroundColor: accent,
              pointBorderColor: dark ? '#18212d' : '#ffffff',
              pointHoverBackgroundColor: ink,
              pointHoverBorderColor: accent,
              borderWidth: 2.4,
              pointRadius: 3.5,
              pointHoverRadius: 5,
            },
          ],
        },
        options: {
          font: { family },
          responsive: true,
          maintainAspectRatio: true,
          animation: animate ? { duration: 450 } : false,
          scales: {
            r: {
              beginAtZero: true,
              min: 0,
              max,
              ticks: { display: false, stepSize: max / 5, backdropColor: 'transparent' },
              grid: { color: line },
              angleLines: { color: line },
              pointLabels: { color: ink, font: { family, size: 12, weight: 600 }, padding: 8 },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              titleFont: { family },
              bodyFont: { family },
              footerFont: { family },
              callbacks: {
                label: (context) =>
                  `${context.dataset.label}：${Number(context.raw).toFixed(1)} / ${max}`,
              },
            },
          },
        },
      });
    };

    const family = cssColor('--font-ui', 'sans-serif');
    const sample = `${config.labels.join(' ')} ${config.datasetLabel} 0123456789`;
    const specs = [`600 12px ${family}`, `400 12px ${family}`];
    const draw = () => buildChart(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (document.fonts?.load && specs.some((spec) => !document.fonts.check(spec, sample))) {
      // 也等待失败的字体请求结束，再用实际可用的字体绘制。
      void Promise.allSettled(specs.map((spec) => document.fonts.load(spec, sample))).then(draw);
    } else {
      draw();
    }

    const observer = new MutationObserver(() => {
      if (chartRef.current) buildChart();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'lang'],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, onReady]);

  return <canvas id="radarChart" ref={canvasRef} aria-label={ariaLabel} />;
}
