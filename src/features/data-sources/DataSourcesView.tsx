'use client';

import { Async, Card, DataBadge, Num, PageHeader } from '@/components/ui';
import { dateTime } from '@/lib/format';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';

const STATUS_AR: Record<string, string> = {
  Connected: 'متصل',
  'Reference only': 'مرجع فقط',
  Syncing: 'جارٍ المزامنة',
  Failed: 'فشل',
  Stale: 'قديم',
};

const VERIFY_AR: Record<string, string> = {
  'Pending Verification': 'بانتظار التحقق',
  Simulated: 'محاكاة',
  'Published study': 'دراسة منشورة',
};

export function DataSourcesView() {
  const sources = useApi(() => api.dataSources());
  const quality = useApi(() => api.quality());

  return (
    <div className="page">
      <PageHeader title="مصادر البيانات" subtitle="ما الذي تعتمد عليه المنصة، ومن أين جاء، وما مدى جودته" />
      <Async state={sources}>
        {(items) => (
          <div className="source-grid">
            {items.map((s) => (
              <Card key={s.id}>
                <div className="source-head">
                  <h2>{s.name}</h2>
                  <DataBadge kind={s.kind} />
                </div>
                <p className="muted">{s.description}</p>
                <dl className="facts">
                  <div><dt>الحالة</dt><dd>{STATUS_AR[s.status] ?? s.status}</dd></div>
                  <div><dt>التحقق</dt><dd>{VERIFY_AR[s.verification] ?? s.verification}</dd></div>
                  {s.records !== null && <div><dt>السجلات</dt><dd><Num>{s.records.toLocaleString('en-US')}</Num></dd></div>}
                  <div><dt>آخر تحديث للملف</dt><dd>{dateTime(s.updatedAt)}</dd></div>
                  <div><dt>المسار</dt><dd dir="ltr"><code>{s.path}</code></dd></div>
                </dl>
                {s.license && <p className="hint">{s.license}</p>}
              </Card>
            ))}
          </div>
        )}
      </Async>

      <Card title="تقرير جودة بيانات الأبراج" note="يُحسب عند كل تشغيل">
        <Async state={quality}>
          {(q) => (
            <>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>الفحص</th><th>النتيجة</th><th>الحالة</th></tr></thead>
                  <tbody>
                    {q.checks.map((c) => (
                      <tr key={c.key}>
                        <td>{c.label}</td>
                        <td><strong><Num>{c.value}</Num></strong></td>
                        <td><span className={`status-dot s-${c.status}`}>{c.status === 'ok' ? 'سليم' : c.status === 'warn' ? 'يحتاج انتباهاً' : 'معلومة'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="filters">
                <a className="btn" href="/api/reports/infrastructure.csv">تصدير المواقع CSV</a>
              </div>
            </>
          )}
        </Async>
      </Card>

      <Card title="مرجع علمي: حي الياسمين" note="خريطة منشورة وليست طبقة GIS">
        <div className="study">
          <img src="/images/research/al-yasmeen-study-map.webp" alt="خريطة منطقة الدراسة في حي الياسمين مقسمة إلى 26 منطقة" />
          <div>
            <p>الدراسة المنشورة (2022) رصدت 63 برجاً في مساحة 15.51 كم²، ونسبة الجار الأقرب 0.629 وهي نمط تكتّل. الصورة مرجع بصري فقط ولا تحمل إحداثيات يمكن استخدامها.</p>
            <p className="hint">المصدر: Journal of Natural Sciences, Life & Applied Sciences, 6(2), 43–55. DOI: 10.26389/AJSRP.L160122</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
