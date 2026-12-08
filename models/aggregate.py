import numpy as np

from .constants import CAUSE_AR, N_CAUSES

SIGNAL_TYPES = ['مؤشر ازدحام', 'مرشّح فجوة تغطية', 'أداء غير معتاد (أجهزة قديمة)', 'مؤشر قيود باقة', 'يحتاج مراجعة يدوية']
REVIEW_ACTIONS = [
    'مراجعة حمل الأبراج في الخلية وقت الذروة وإمكانية إعادة توزيع الحمل',
    'التحقق من التغطية داخل المباني وخيارات الاتصال عبر الواي فاي',
    'فحص أنماط الأجهزة القديمة وإعدادات الشبكة فيها',
    'مراجعة سياسة خفض السرعة بعد سقف الباقة',
    'فحص فني يدوي لمؤشرات الخلية',
]


def confidence_level(n: int) -> str:
    if n >= 100:
        return 'high'
    if n >= 50:
        return 'medium'
    return 'low'


def aggregate_areas(a, areas, k_min: int) -> list[dict]:
    exposure_all = np.where(a.sada_flag, (100 - a.score) / 100 * a.churn_p * a.value, 0.0)
    totals = []
    for _, row in areas.iterrows():
        i = int(row['area_id'])
        mask = a.area == i
        totals.append(exposure_all[mask].sum())
    top = max(max(totals), 1e-9)

    out = []
    for _, row in areas.iterrows():
        i = int(row['area_id'])
        mask = a.area == i
        n = int(mask.sum())
        base = {
            'id': i,
            'name': str(row['name']),
            'lat': round(float(row['lat']), 5),
            'lon': round(float(row['lon']), 5),
            'cellDeg': float(row['cell_deg']) if 'cell_deg' in areas.columns else 0.05,
            'osmHint': str(row['osm_hint']) if 'osm_hint' in areas.columns and str(row['osm_hint']) != 'nan' else '',
            'customers': n,
            'suppressed': n < k_min,
        }
        if n < k_min:
            out.append(base)
            continue
        flagged = mask & a.sada_flag
        silent = mask & a.silent
        counts = np.bincount(a.cause[flagged], minlength=N_CAUSES + 1)
        top_cause = int(counts.argmax()) if flagged.any() else -1
        priority = round(100 * (totals[i] / top) ** 0.5, 1)
        silent_share = float(silent.sum()) / n
        avg_score = float(a.score[mask].mean())
        series = a.series[mask].mean(0)
        towers = np.unique(a.tower[mask])
        base.update({
            'flagged': int(flagged.sum()),
            'silent': int(silent.sum()),
            'silentShare': round(silent_share * 100, 1),
            'avgScore': round(avg_score, 1),
            'avgChurn': round(float(a.churn_p[mask].mean()) * 100, 1),
            'complaintRate': round(float((a.complaints[mask] > 0).mean()) * 100, 1),
            'avgDropPct': round(float(a.drop[mask].mean()), 2),
            'avgFailPct': round(float(a.fail[mask].mean()), 2),
            'avgThroughputMbps': round(float(a.thr[mask].mean()), 1),
            'avgLatencyMs': round(float(a.lat[mask].mean()), 0),
            'avgRsrpDbm': round(float(a.rsrp[mask].mean()), 0),
            'causeCounts': counts[:N_CAUSES].tolist(),
            'topCause': top_cause,
            'topCauseName': CAUSE_AR[top_cause] if top_cause >= 0 else None,
            'signalType': SIGNAL_TYPES[top_cause] if top_cause >= 0 else None,
            'suggestedReview': REVIEW_ACTIONS[top_cause] if top_cause >= 0 else None,
            'priority': priority,
            'confidence': confidence_level(n),
            'series': np.round(series, 1).tolist(),
            'worstHour': int(series.argmin()),
            'towers': int(len(towers)),
            'alertTowers': int(a.tower_alert[towers].sum()),
        })
        out.append(base)
    return out


def explain(area: dict) -> dict:
    if area['suppressed']:
        return {'summary': 'عدد العملاء في هذه الخلية أقل من الحد الأدنى للعرض حمايةً للخصوصية.', 'evidence': [], 'caveats': []}
    evidence = [
        f'{area["silent"]} عميل متضرر دون شكوى من {area["customers"]} ({area["silentShare"]}%)',
        f'متوسط درجة التجربة {area["avgScore"]} من 100',
        f'متوسط انقطاع المكالمات {area["avgDropPct"]}% وفشل البيانات {area["avgFailPct"]}%',
        f'متوسط السرعة {area["avgThroughputMbps"]} Mbps وقوة الإشارة {int(area["avgRsrpDbm"])} dBm',
        f'أسوأ ساعة خلال اليوم {area["worstHour"]:02d}:00',
    ]
    caveats = []
    if area['confidence'] != 'high':
        caveats.append('حجم العينة في الخلية محدود، فالنتيجة تستحق التحقق وليست حكماً نهائياً')
    if area['complaintRate'] > 15:
        caveats.append('نسبة الشكاوى مرتفعة نسبياً هنا، فهذه الخلية ليست صامتة بالكامل')
    caveats.append('المؤشرات من بيانات محاكاة، وتحتاج قياسات المشغّل الفعلية للتأكيد')
    cause = area['topCauseName'] or 'غير محدد'
    return {
        'summary': f'الخلية تستدعي المراجعة: السبب الأبرز «{cause}»، رغم أن {100 - area["complaintRate"]:.0f}% من عملائها لم يقدّموا شكوى.',
        'evidence': evidence,
        'caveats': caveats,
    }
