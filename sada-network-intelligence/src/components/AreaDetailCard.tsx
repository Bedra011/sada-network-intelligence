import { HBars, Lines } from '@/components/Charts';
import { ConfidenceBadge, DataBadge, Num } from '@/components/ui';
import { CAUSE_COLORS } from '@/lib/colors';
import { hourLabel } from '@/lib/format';
import type { AreaDetail } from '@/types';

const CAUSES = ['ازدحام البرج', 'ضعف التغطية داخل المبنى', 'جهاز قديم', 'قيود الباقة'];

export function AreaDetailCard({ area, onClose }: { area: AreaDetail; onClose?: () => void }) {
  return (
    <div className="detail">
      <div className="detail-top">
        <div>
          <strong className="detail-title">{area.name}</strong>
          {area.osmHint && <span className="muted small"> · قرب <bdi>{area.osmHint}</bdi></span>}
        </div>
        {onClose && <button className="link-btn" onClick={onClose}>رجوع إلى القائمة</button>}
      </div>
      <div className="badge-row">
        <DataBadge kind={area.dataKind} />
        {area.confidence && <ConfidenceBadge level={area.confidence} />}
        {area.signalType && <span className="chip-static">{area.signalType}</span>}
      </div>

      <div className="stat-grid">
        <div><span>الأولوية</span><strong><Num>{area.priority?.toFixed(0)}</Num></strong></div>
        <div><span>صامتون</span><strong><Num>{area.silent}</Num></strong></div>
        <div><span>متوسط التجربة</span><strong><Num>{area.avgScore}</Num></strong></div>
        <div><span>العملاء</span><strong><Num>{area.customers}</Num></strong></div>
      </div>

      <div className="block">
        <span className="muted">لماذا هذه الخلية؟</span>
        <p>{area.explanation.summary}</p>
      </div>

      <div className="block">
        <span className="muted">المؤشرات الداعمة</span>
        <ul className="plain-list">
          {area.explanation.evidence.map((e) => <li key={e}>{e}</li>)}
        </ul>
      </div>

      {area.series && (
        <div>
          <span className="muted small">متوسط التجربة خلال اليوم</span>
          <Lines height={130} width={320} labels={Array.from({ length: 24 }, (_, h) => hourLabel(h))} min={0} max={100} markers={area.worstHour !== undefined ? [area.worstHour] : []} series={[{ name: 'الخلية', values: area.series, color: '#ff5d6c' }]} />
        </div>
      )}

      {area.causeCounts && (
        <div>
          <span className="muted small">توزيع الأسباب في الخلية</span>
          <HBars items={CAUSES.map((c, i) => ({ label: c, value: area.causeCounts?.[i] ?? 0, color: CAUSE_COLORS[i] }))} />
        </div>
      )}

      {area.suggestedReview && (
        <div className="block accent">
          <span className="muted">إجراء المراجعة المقترح</span>
          <p>{area.suggestedReview}</p>
        </div>
      )}

      <div className="block caveats">
        <span className="muted">حدود هذه النتيجة</span>
        <ul className="plain-list">
          {area.explanation.caveats.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </div>
    </div>
  );
}
