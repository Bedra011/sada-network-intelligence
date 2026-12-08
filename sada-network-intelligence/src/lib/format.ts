const nf = new Intl.NumberFormat('en-US');

export const num = (v: number | null | undefined) => (v === null || v === undefined ? '—' : nf.format(Math.round(v)));
export const dec = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? '—' : v.toFixed(d));
export const pct = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? '—' : `${v.toFixed(d)}%`);
export const sar = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${nf.format(Math.round(v))} ريال`);
export const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return 'غير متوفر';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'غير متوفر';
  return d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}
