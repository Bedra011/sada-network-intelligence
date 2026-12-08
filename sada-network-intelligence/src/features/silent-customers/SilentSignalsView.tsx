'use client';

import { useState } from 'react';
import { AreaDetailCard } from '@/components/AreaDetailCard';
import { Async, Card, ConfidenceBadge, DataBadge, Num, PageHeader } from '@/components/ui';
import { CAUSE_COLORS } from '@/lib/colors';
import { useApi } from '@/lib/useApi';
import { api } from '@/services/api';

const CAUSES = ['ازدحام البرج', 'ضعف التغطية داخل المبنى', 'جهاز قديم', 'قيود الباقة'];

export function SilentSignalsView() {
  const meta = useApi(() => api.meta());
  const [cause, setCause] = useState<number | null>(null);
  const [minPriority, setMinPriority] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const list = useApi(() => api.areas({ cause, minPriority, limit: 60 }), [cause, minPriority]);
  const detail = useApi(() => (selected === null ? Promise.resolve(null) : api.area(selected)), [selected]);

  return (
    <div className="page">
      <PageHeader title="الإشارات الصامتة" subtitle="خلايا يتدهور فيها أداء الشبكة رغم قلة الشكاوى. تُعرض مجمّعة ولا تكشف أفراداً" />
      <div className="notice">
        <DataBadge kind="simulated" />
        <span>تُخفى أي خلية فيها أقل من <Num>{meta.data?.minGroupSize ?? 30}</Num> عميلاً. لا تُعرض أسماء ولا أرقام ولا معرّفات أفراد. التحليل على مستوى العميل معطّل افتراضياً.</span>
      </div>
      <div className="filters">
        <select value={cause ?? ''} onChange={(e) => { setCause(e.target.value === '' ? null : Number(e.target.value)); setSelected(null); }} aria-label="السبب">
          <option value="">كل الأسباب</option>
          {CAUSES.map((c, i) => <option key={c} value={i}>{c}</option>)}
        </select>
        <select value={minPriority} onChange={(e) => { setMinPriority(Number(e.target.value)); setSelected(null); }} aria-label="الأولوية">
          <option value={0}>كل الأولويات</option>
          <option value={40}>أولوية 40 فأعلى</option>
          <option value={60}>أولوية 60 فأعلى</option>
          <option value={80}>أولوية 80 فأعلى</option>
        </select>
        <a className="btn" href="/api/reports/areas.csv">تصدير CSV</a>
      </div>

      <div className="split">
        <Card>
          <Async state={list}>
            {(page) => (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>الخلية</th><th>نوع الإشارة</th><th>عملاء</th><th>صامتون</th><th>التجربة</th><th>الأولوية</th><th>الثقة</th></tr>
                  </thead>
                  <tbody>
                    {page.items.map((a) => (
                      <tr key={a.id} className={selected === a.id ? 'row-on' : ''} onClick={() => setSelected(a.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSelected(a.id)}>
                        <td><strong>{a.name}</strong></td>
                        <td><span className="cause-chip" style={{ borderColor: CAUSE_COLORS[a.topCause ?? 4] }}>{a.signalType}</span></td>
                        <td><Num>{a.customers}</Num></td>
                        <td><Num>{a.silent}</Num> <small className="muted">(<Num>{a.silentShare}%</Num>)</small></td>
                        <td><Num>{a.avgScore}</Num></td>
                        <td><strong><Num>{a.priority?.toFixed(0)}</Num></strong></td>
                        <td>{a.confidence && <ConfidenceBadge level={a.confidence} />}</td>
                      </tr>
                    ))}
                    {page.items.length === 0 && <tr><td colSpan={7} className="muted center">لا توجد نتائج لهذه التصفية</td></tr>}
                  </tbody>
                </table>
                <p className="hint"><Num>{page.total}</Num> خلية مطابقة</p>
              </div>
            )}
          </Async>
        </Card>
        <Card title="تفاصيل الخلية">
          {selected === null && <p className="muted">اختر خلية من الجدول لعرض الأدلة وحدود النتيجة.</p>}
          {selected !== null && <Async state={detail}>{(d) => (d ? <AreaDetailCard area={d} /> : null)}</Async>}
        </Card>
      </div>
    </div>
  );
}
