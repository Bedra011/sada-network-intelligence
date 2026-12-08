'use client';

import Link from 'next/link';
import { Columns, HBars } from '@/components/Charts';
import { Async, Card, ConfidenceBadge, DataBadge, Kpi, Num, PageHeader, ScoreBadge } from '@/components/ui';
import { num, pct, sar } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';

export function PredictionsView() {
  const churn = useApi(() => api.churn());
  const eco = useApi(() => api.economics());

  return (
    <div className="page">
      <PageHeader title="التنبؤات" subtitle="أين يرتفع خطر المغادرة، وكم يكفي من التعويض لاستبقاء العملاء" />
      <Async state={churn}>
        {(c) => (
          <>
            <div className="kpi-grid">
              <Kpi label="دقة التنبؤ (AUC)" value={c.auc.toFixed(2)} hint="تحقق متقاطع 5 طيات" tone="sky" badge="simulated" />
              <Kpi label="احتمال مغادرة الصامتين" value={pct(c.silentChurn)} tone="rose" badge="simulated" />
              <Kpi label="المتوسط العام" value={pct(c.overallChurn)} tone="teal" badge="simulated" />
            </div>

            <div className="grid-2">
              <Card title="المغادرة المتوقعة حسب درجة التجربة" note="كلما ساءت التجربة ارتفع الخطر">
                <Columns color="#ff6b6b" unit="%" items={c.buckets.map((b) => ({ label: b.range, value: b.avgChurn }))} />
              </Card>

              <Async state={eco}>
                {(e) => (
                  <Card title="المحسّن مقابل التعويض الموحّد">
                    <div className="compare">
                      <div className="compare-col win">
                        <span className="muted">المحسّن</span>
                        <strong><Num>{sar(e.optimizer.net)}</Num></strong>
                        <small>صافي القيمة</small>
                        <small>تعويضات <Num>{sar(e.optimizer.compensation)}</Num></small>
                      </div>
                      <div className="compare-col">
                        <span className="muted">تعويض موحّد 25 ريال</span>
                        <strong><Num>{sar(e.uniform.net)}</Num></strong>
                        <small>صافي القيمة</small>
                        <small>تعويضات <Num>{sar(e.uniform.compensation)}</Num></small>
                      </div>
                    </div>
                    <p className="muted small">يوفّر المحسّن <Num>{pct(e.compSavingPct)}</Num> من التعويضات لأنه يعوّض فقط من تستحق قيمته ذلك.</p>
                    <HBars
                      color="#ffb547"
                      items={e.tiers.map((t) => ({ label: t.amount === 0 ? 'بدون رصيد' : `${t.amount} ريال`, value: t.customers, display: num(t.customers) }))}
                    />
                  </Card>
                )}
              </Async>
            </div>

            <Card title="المناطق الأعلى خطراً" note="مستوى منطقة فقط، دون أي بيانات فردية">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>المنطقة</th><th>العملاء</th><th>متوسط التجربة</th><th>متوسط المغادرة</th><th>صامتون</th><th>السبب الغالب</th><th>الثقة</th><th></th></tr>
                  </thead>
                  <tbody>
                    {c.topAtRiskAreas.map((r) => (
                      <tr key={r.id}>
                        <td>{r.name}</td>
                        <td><Num>{num(r.customers)}</Num></td>
                        <td><ScoreBadge score={r.avgScore} /></td>
                        <td><Num>{r.avgChurn.toFixed(0)}%</Num></td>
                        <td><Num>{num(r.silent)}</Num></td>
                        <td>{r.topCauseName ?? '—'}</td>
                        <td><ConfidenceBadge level={r.confidence} /></td>
                        <td><Link className="link" href={`/network-map?area=${r.id}`}>على الخريطة</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small"><DataBadge kind="simulated" /> الأرقام ناتجة من بيانات محاكاة موزّعة على مواقع حقيقية.</p>
            </Card>
          </>
        )}
      </Async>
    </div>
  );
}
