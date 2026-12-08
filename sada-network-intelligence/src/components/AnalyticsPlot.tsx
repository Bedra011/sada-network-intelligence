'use client';

import { useMemo } from 'react';
import { metricValue, Metric, severity } from '@/lib/map';
import type { Area } from '@/types';

interface Props {
  areas: Area[];
  metric: Metric;
  hour: number;
  selectedArea: number | null;
  onSelectArea: (id: number | null) => void;
}

const W = 720;
const H = 460;
const PAD = { l: 56, r: 20, t: 24, b: 46 };

function ramp(t: number): string {
  if (t < 0.5) return `rgba(${Math.round(61 + (255 - 61) * (t / 0.5))},${Math.round(220 - 20 * (t / 0.5))},${Math.round(151 - 64 * (t / 0.5))},0.78)`;
  const u = (t - 0.5) / 0.5;
  return `rgba(255,${Math.round(200 - 107 * u)},${Math.round(87 + 21 * u)},0.85)`;
}

export default function AnalyticsPlot({ areas, metric, hour, selectedArea, onSelectArea }: Props) {
  const visible = useMemo(() => areas.filter((a) => !a.suppressed), [areas]);
  const values = useMemo(() => visible.map((a) => metricValue(a, metric, hour)), [visible, metric, hour]);
  const xs = visible.map((a) => a.avgScore ?? 0);
  const ys = visible.map((a) => a.silentShare ?? 0);
  const [x0, x1] = [Math.floor(Math.min(...xs, 100) / 5) * 5, Math.ceil(Math.max(...xs, 0) / 5) * 5];
  const y1 = Math.ceil(Math.max(...ys, 1) / 5) * 5;
  const sx = (v: number) => PAD.l + ((x1 - v) / Math.max(x1 - x0, 1)) * (W - PAD.l - PAD.r);
  const sy = (v: number) => H - PAD.b - (v / y1) * (H - PAD.t - PAD.b);
  const maxN = Math.max(...visible.map((a) => a.customers), 1);

  return (
    <div className="analytics-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="رسم تحليلي مجرد: متوسط التجربة مقابل نسبة الصامتين لكل خلية">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(y1 * t)} y2={sy(y1 * t)} className="grid-line" />
            <text x={PAD.l - 8} y={sy(y1 * t) + 4} textAnchor="end" className="axis">{(y1 * t).toFixed(0)}%</text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const v = x0 + (x1 - x0) * t;
          return <text key={t} x={sx(v)} y={H - PAD.b + 18} textAnchor="middle" className="axis">{v.toFixed(0)}</text>;
        })}
        <text x={W / 2} y={H - 8} textAnchor="middle" className="axis-title">متوسط درجة التجربة في الخلية (الأسوأ جهة اليمين)</text>
        <text x={14} y={H / 2} textAnchor="middle" className="axis-title" transform={`rotate(-90 14 ${H / 2})`}>نسبة العملاء الصامتين</text>
        {visible.map((a, i) => (
          <circle
            key={a.id}
            cx={sx(xs[i])}
            cy={sy(ys[i])}
            r={5 + 13 * Math.sqrt(a.customers / maxN)}
            fill={ramp(severity(values, values[i], metric))}
            stroke={selectedArea === a.id ? '#fff' : 'rgba(255,255,255,0.25)'}
            strokeWidth={selectedArea === a.id ? 2.6 : 1}
            tabIndex={0}
            role="button"
            aria-label={`${a.name}: تجربة ${a.avgScore}، صامتون ${a.silentShare}%`}
            onClick={() => onSelectArea(a.id)}
            onKeyDown={(e) => e.key === 'Enter' && onSelectArea(a.id)}
          >
            <title>{`${a.name} · تجربة ${a.avgScore} · صامتون ${a.silentShare}% · ${a.customers} عميل`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
