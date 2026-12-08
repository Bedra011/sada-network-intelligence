'use client';

import Link from 'next/link';
import { Columns, HBars, Lines } from '@/components/Charts';
import { Async, Card, ConfidenceBadge, DataBadge, Kpi, Num, PageHeader } from '@/components/ui';
import { CAUSE_COLORS } from '@/lib/colors';
import { dateTime, hourLabel, num, pct, sar } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';

export function DashboardView() {
  const summary = useApi(() => api.summary());
  const kpis = useApi(() => api.kpis());
  const insights = useApi(() => api.insights());
  const hourly = useApi(() => api.hourly());
  const meta = useApi(() => api.meta());
  const areas = useApi(() => api.areas({ limit: 8 }));

  return (
    <div className="page">
      <PageHeader title="لوحة القيادة" subtitle="أين يعاني العملاء بصمت، ولماذا، وماذا نراجع أولاً" />
      <Async state={summary}>
        {(s) => (
          <div className="kpi-grid">
            <Kpi label="مواقع الأبراج المسجلة" value={num(s.totalSites)} hint="OpenStreetMap · ملكية غير موثّقة" tone="sky" badge="real" />
            <Kpi label="خلايا مرصودة" value={num(s.monitoredAreas)} hint={`${num(s.suppressedAreas)} خلية مخفية لصغر العينة`} tone="teal" badge="simulated" />
            <Kpi label="خلايا تستدعي المراجعة" value={num(s.areasRequiringReview)} hint="أولوية 60 فأعلى" tone="rose" badge="simulated" />
            <Kpi label="مؤشر جودة الشبكة" value={s.networkQualityIndex.toFixed(1)} hint="متوسط درجة التجربة من 100" tone="amber" badge="simulated" />
            <Kpi label="تحديث بيانات المحاكاة" value={<span className="small-value">{dateTime(s.generatedAt)}</span>} hint={`ملف المواقع: ${dateTime(s.infrastructureUpdatedAt)}`} tone="violet" />
          </div>
        )}
      </Async>

      <div className="grid-2">
        <Card title="الخلايا الأعلى أولوية" note="اضغط «الخريطة» لعرضها جغرافياً">
          <Async state={areas}>
            {(page) => (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>الخلية</th><th>السبب الأبرز</th><th>صامتون</th><th>التجربة</th><th>الأولوية</th><th>الثقة</th></tr>
                  </thead>
                  <tbody>
                    {page.items.map((a) => (
                      <tr key={a.id}>
                        <td><strong>{a.name}</strong></td>
                        <td>{a.topCauseName}</td>
                        <td><Num>{a.silent}</Num></td>
                        <td><Num>{a.avgScore}</Num></td>
                        <td><strong><Num>{a.priority?.toFixed(0)}</Num></strong></td>
                        <td>{a.confidence && <ConfidenceBadge level={a.confidence} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="table-foot"><Link href="/network-map" className="link-btn">فتح الخريطة</Link><Link href="/silent-customers" className="link-btn">كل الإشارات</Link></div>
              </div>
            )}
          </Async>
        </Card>

        <Card title="ما الذي اكتشفناه؟" note="محاكاة">
          <Async state={insights}>
            {(i) => (
              <ul className="insights">
                {i.items.map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
          </Async>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="تجربة الصامتين على مدار اليوم" note="متوسط الدرجة لكل ساعة">
          <Async state={hourly}>
            {(h) => (
              <Lines
                labels={h.hours.map(hourLabel)}
                min={0}
                max={100}
                markers={[h.worstHour]}
                series={[
                  { name: 'الصامتون', values: h.silentScore, color: '#ff5d6c' },
                  { name: 'كل العملاء', values: h.allScore, color: '#8a98ad', dashed: true },
                ]}
              />
            )}
          </Async>
        </Card>

        <Card title="أسباب المشكلة" note="للعملاء المرصودين">
          <Async state={kpis}>
            {(k) => (
              <Async state={meta}>
                {(m) => <HBars items={m.causes.slice(0, 4).map((c, i) => ({ label: c, value: k.causeCounts[i], color: CAUSE_COLORS[i] }))} />}
              </Async>
            )}
          </Async>
        </Card>
      </div>

      <Async state={kpis}>
        {(k) => (
          <div className="grid-2">
            <Card title="الاكتشاف: «صدى» مقابل النظام التقليدي" note="الحقيقة المرجعية من المحاكاة">
              {k.sadaSilent !== undefined ? (
                <Columns
                  unit="%"
                  items={[
                    { label: 'الصامتون — تقليدي', value: k.tradSilent ?? 0, color: '#8a98ad' },
                    { label: 'الصامتون — صدى', value: k.sadaSilent ?? 0, color: '#4fd1e8' },
                    { label: 'الدقة — تقليدي', value: k.tradPrecision ?? 0, color: '#8a98ad' },
                    { label: 'الدقة — صدى', value: k.sadaPrecision ?? 0, color: '#4fd1e8' },
                  ]}
                />
              ) : (
                <p className="muted">المقارنة تتطلب ملف labels.csv يحوي الحقيقة المرجعية.</p>
              )}
              <p className="hint">هذه أرقام محاكاة تثبت صحة المنطق، وليست أداءً على شبكة حقيقية.</p>
            </Card>
            <Card title="القيمة الاقتصادية" note="محاكاة">
              <div className="compare">
                <div className="compare-col win"><span className="muted">المحسّن</span><strong><Num>{sar(k.netOpt)}</Num></strong><small>صافي القيمة</small></div>
                <div className="compare-col"><span className="muted">تعويض موحّد</span><strong><Num>{sar(k.netUniform)}</Num></strong><small>صافي القيمة</small></div>
              </div>
              <p className="hint">يوفّر المحسّن <Num>{pct(k.compSavingPct)}</Num> من التعويضات.</p>
              <div className="badge-row"><DataBadge kind="simulated" /></div>
            </Card>
          </div>
        )}
      </Async>
    </div>
  );
}
