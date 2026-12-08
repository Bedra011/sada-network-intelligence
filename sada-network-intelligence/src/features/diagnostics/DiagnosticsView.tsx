'use client';

import { useState } from 'react';
import { HBars } from '@/components/Charts';
import { Async, Card, Kpi, PageHeader } from '@/components/ui';
import { CAUSE_COLORS } from '@/lib/colors';
import { num, pct } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';
import type { DiagnosisResult, LineStatsInput } from '@/types';

const FEATURE_AR: Record<string, string> = {
  drop: 'انقطاع المكالمات', fail: 'فشل البيانات', thr: 'السرعة', lat: 'التأخر', rsrp: 'قوة الإشارة',
  device_age: 'عمر الجهاز', peak_ratio: 'تركّز الأعطال في الذروة', throttled: 'تخفيض السرعة', inc: 'الحوادث', score: 'درجة التجربة',
};

const PRESETS: { label: string; values: LineStatsInput }[] = [
  { label: 'ازدحام برج', values: { throughput_mbps: 9, latency_ms: 120, failure_pct: 6, rsrp_dbm: -92, peak_failure_ratio: 0.85, tower_load: 0.92, device_age_years: 2, cap_throttled: false, neighbors_degraded_pct: 55 } },
  { label: 'داخل المبنى', values: { throughput_mbps: 18, latency_ms: 70, failure_pct: 4.5, rsrp_dbm: -113, peak_failure_ratio: 0.4, tower_load: 0.4, device_age_years: 2, cap_throttled: false, neighbors_degraded_pct: 8 } },
  { label: 'جهاز قديم', values: { throughput_mbps: 14, latency_ms: 65, failure_pct: 4, rsrp_dbm: -90, peak_failure_ratio: 0.5, tower_load: 0.5, device_age_years: 6.5, cap_throttled: false, neighbors_degraded_pct: 5 } },
  { label: 'سقف الباقة', values: { throughput_mbps: 4.2, latency_ms: 40, failure_pct: 2, rsrp_dbm: -92, peak_failure_ratio: 0.5, tower_load: 0.5, device_age_years: 2, cap_throttled: true, neighbors_degraded_pct: 5 } },
];

const FIELDS: { key: keyof LineStatsInput; label: string; step: number }[] = [
  { key: 'throughput_mbps', label: 'السرعة (Mbps)', step: 0.5 },
  { key: 'latency_ms', label: 'التأخر (ms)', step: 5 },
  { key: 'failure_pct', label: 'فشل البيانات %', step: 0.5 },
  { key: 'rsrp_dbm', label: 'الإشارة (dBm)', step: 1 },
  { key: 'peak_failure_ratio', label: 'نسبة أعطال الذروة', step: 0.05 },
  { key: 'tower_load', label: 'حمل البرج', step: 0.05 },
  { key: 'device_age_years', label: 'عمر الجهاز (سنة)', step: 0.5 },
  { key: 'neighbors_degraded_pct', label: 'الجيران المتضررون %', step: 1 },
];

export function DiagnosticsView() {
  const summary = useApi(() => api.diagnosticsSummary());
  const [stats, setStats] = useState<LineStatsInput>(PRESETS[0].values);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (body: LineStatsInput) => {
    setError(null);
    try {
      setResult(await api.diagnose(body));
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
  };

  return (
    <div className="page">
      <PageHeader title="التشخيص" subtitle="كيف يحدد «صدى» سبب المشكلة من سجلات الشبكة دون أي فحص نشط على العميل" />
      <Async state={summary}>
        {(s) => {
          const max = Math.max(...s.byArea.flatMap((d) => d.counts), 1);
          return (
            <>
              <div className="kpi-grid">
                <Kpi label="طريقة التشخيص" value={s.method === 'random_forest' ? 'غابة عشوائية' : 'قواعد'} tone="sky" />
                <Kpi label="دقة التشخيص" value={pct(s.accuracy)} hint="على عينة اختبار مفصولة" tone="teal" />
                <Kpi label="متوسط الثقة" value={pct(s.avgConfidence)} tone="amber" />
                <Kpi label="يحتاج فحصاً يدوياً" value={num(s.manualReview)} tone="rose" />
              </div>

              <div className="grid-2">
                <Card title="توزيع الأسباب">
                  <HBars items={s.causes.map((c, i) => ({ label: c, value: s.counts[i], color: CAUSE_COLORS[i] }))} />
                </Card>
                <Card title="أهم المؤشرات في القرار" note="أهمية الميزة في النموذج">
                  {Object.keys(s.importance).length ? (
                    <HBars
                      color="#4fd1e8"
                      items={Object.entries(s.importance).slice(0, 6).map(([k, v]) => ({ label: FEATURE_AR[k] ?? k, value: v * 100, display: `${(v * 100).toFixed(0)}%` }))}
                    />
                  ) : (
                    <p className="muted">أهمية الميزات تظهر عند استخدام نموذج مدرَّب على بيانات مصنَّفة.</p>
                  )}
                </Card>
              </div>

              <Card title="السبب في كل منطقة تحليل" note="مناطق لا يقل عدد عملائها عن الحد الأدنى للخصوصية · محاكاة">
                <div className="table-wrap">
                  <table className="heat-table">
                    <thead>
                      <tr><th>المنطقة</th>{s.causes.map((c) => <th key={c}>{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {s.byArea.map((d) => (
                        <tr key={d.area}>
                          <td>{d.area}</td>
                          {d.counts.map((v, i) => (
                            <td key={i} style={{ background: `color-mix(in srgb, ${CAUSE_COLORS[i]} ${Math.round((v / max) * 70)}%, transparent)` }}>
                              <bdi className="num">{v}</bdi>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          );
        }}
      </Async>

      <Card title="جرّب التشخيص بنفسك" note="أرسل مؤشرات خط إلى الـ API وشاهد النتيجة">
        <div className="chips">
          {PRESETS.map((p) => (
            <button key={p.label} className="chip" onClick={() => { setStats(p.values); run(p.values); }}>{p.label}</button>
          ))}
        </div>
        <div className="form-grid">
          {FIELDS.map((f) => (
            <label key={f.key}>
              <span>{f.label}</span>
              <input
                type="number"
                dir="ltr"
                step={f.step}
                value={stats[f.key] as number}
                onChange={(e) => setStats({ ...stats, [f.key]: Number(e.target.value) })}
              />
            </label>
          ))}
          <label className="check">
            <input type="checkbox" checked={stats.cap_throttled} onChange={(e) => setStats({ ...stats, cap_throttled: e.target.checked })} />
            <span>تم تخفيض السرعة بعد سقف الباقة</span>
          </label>
        </div>
        <button className="primary" onClick={() => run(stats)}>شخّص</button>
        {error && <div className="state error">{error}</div>}
        {result && (
          <div className="result">
            <strong>{result.cause_ar}</strong>
            <p>{result.reason}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
