import type { ReactNode } from 'react';
import type { ApiState } from '@/lib/useApi';

export function Num({ children }: { children: ReactNode }) {
  return <bdi className="num">{children}</bdi>;
}

export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </header>
  );
}

export function Card({ title, note, children, className = '' }: { title?: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-head">
          <h2>{title}</h2>
          {note && <span className="muted">{note}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, hint, tone = 'teal', badge }: { label: string; value: ReactNode; hint?: string; tone?: 'teal' | 'rose' | 'amber' | 'sky' | 'violet'; badge?: 'real' | 'simulated' }) {
  return (
    <div className={`kpi tone-${tone}`}>
      <span className="kpi-label">{label}{badge && <DataBadge kind={badge} />}</span>
      <strong className="kpi-value">
        <Num>{value}</Num>
      </strong>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  );
}

export function Async<T>({ state, children }: { state: ApiState<T>; children: (data: T) => ReactNode }) {
  if (state.error) return <div className="state error">{state.error}</div>;
  if (!state.data) return <div className="state">جارٍ التحميل…</div>;
  return <>{children(state.data)}</>;
}

export function ScoreBadge({ score }: { score: number }) {
  const tone = score < 48 ? 'rose' : score < 72 ? 'amber' : 'teal';
  return (
    <span className={`badge tone-${tone}`}>
      <Num>{score.toFixed(0)}</Num>
    </span>
  );
}

const KIND_LABEL: Record<string, string> = { real: 'بيانات حقيقية', simulated: 'محاكاة', reference: 'مرجع علمي' };

export function DataBadge({ kind }: { kind: 'real' | 'simulated' | 'reference' }) {
  return <span className={`data-badge kind-${kind}`}>{KIND_LABEL[kind]}</span>;
}

const CONF_LABEL = { high: 'ثقة مرتفعة', medium: 'ثقة متوسطة', low: 'ثقة منخفضة' } as const;

export function ConfidenceBadge({ level }: { level: 'high' | 'medium' | 'low' }) {
  return <span className={`conf-badge conf-${level}`}>{CONF_LABEL[level]}</span>;
}
