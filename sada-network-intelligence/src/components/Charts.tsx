import { dec } from '@/lib/format';

export interface BarItem {
  label: string;
  value: number;
  color?: string;
  display?: string;
}

export function HBars({ items, max, color = '#4fd1e8' }: { items: BarItem[]; max?: number; color?: string }) {
  const top = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="hbars">
      {items.map((i) => (
        <div className="hbar" key={i.label}>
          <span className="hbar-label">{i.label}</span>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${Math.max((i.value / top) * 100, 1.5)}%`, background: i.color ?? color }} />
          </div>
          <bdi className="num hbar-value">{i.display ?? dec(i.value, 0)}</bdi>
        </div>
      ))}
    </div>
  );
}

export function Columns({ items, unit = '', color = '#4fd1e8', height = 180 }: { items: BarItem[]; unit?: string; color?: string; height?: number }) {
  const top = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="columns" style={{ height: height + 56 }}>
      {items.map((i) => (
        <div className="column" key={i.label}>
          <bdi className="num strong">{i.display ?? `${dec(i.value)}${unit}`}</bdi>
          <div className="column-track" style={{ height }}>
            <div className="column-fill" style={{ height: `${Math.max((i.value / top) * 100, 2)}%`, background: i.color ?? color }} />
          </div>
          <bdi className="muted">{i.label}</bdi>
        </div>
      ))}
    </div>
  );
}

export interface LineSeries {
  name: string;
  values: number[];
  color: string;
  dashed?: boolean;
}

export function Lines({ series, labels, min, max, height = 220, width = 600, markers = [] }: {
  series: LineSeries[];
  labels: string[];
  min: number;
  max: number;
  height?: number;
  width?: number;
  markers?: number[];
}) {
  const w = width;
  const h = height;
  const pad = { l: 34, r: 8, t: 10, b: 22 };
  const n = labels.length;
  const sx = (i: number) => pad.l + (i / (n - 1)) * (w - pad.l - pad.r);
  const sy = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b);
  const ticks = [min, min + (max - min) / 2, max];
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="chart" role="img" style={{ height }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={sy(t)} y2={sy(t)} className="grid-line" />
            <text x={pad.l - 6} y={sy(t) + 4} textAnchor="end" className="axis">{Math.round(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % 3 === 0 ? <text key={l} x={sx(i)} y={h - 6} textAnchor="middle" className="axis">{l.slice(0, 2)}</text> : null))}
        {markers.map((m) => (
          <line key={m} x1={sx(m)} x2={sx(m)} y1={pad.t} y2={h - pad.b} className="marker-line" />
        ))}
        {series.map((s) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={s.color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeDasharray={s.dashed ? '5 4' : undefined}
            points={s.values.map((v, i) => `${sx(i)},${sy(v)}`).join(' ')}
          />
        ))}
      </svg>
      {series.length > 1 && <div className="legend">
        {series.map((s) => (
          <span key={s.name}>
            <i style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>}
    </div>
  );
}
