from dataclasses import dataclass

CAUSES_AR = {
    'plan': 'قيود الباقة',
    'indoor': 'ضعف التغطية داخل المبنى',
    'congestion': 'ازدحام البرج',
    'device': 'جهاز قديم',
    'manual_review': 'يحتاج فحصاً يدوياً',
}


@dataclass
class LineStats:
    throughput_mbps: float
    latency_ms: float
    failure_pct: float
    rsrp_dbm: float
    peak_failure_ratio: float
    tower_load: float
    device_age_years: float
    cap_throttled: bool
    neighbors_degraded_pct: float


@dataclass
class Diagnosis:
    cause: str
    cause_ar: str
    reason: str


def diagnose(s: LineStats) -> Diagnosis:
    if s.cap_throttled:
        cause = 'plan'
        reason = f'السرعة {s.throughput_mbps:.1f} Mbps بعد تجاوز سقف الباقة'
    elif s.rsrp_dbm <= -105 and s.peak_failure_ratio < 0.6:
        cause = 'indoor'
        reason = f'إشارة ضعيفة ({s.rsrp_dbm:.0f} dBm) طوال اليوم وليست مرتبطة بالذروة'
    elif s.peak_failure_ratio >= 0.65 and s.tower_load >= 0.8 and s.neighbors_degraded_pct >= 30 and s.rsrp_dbm > -100:
        cause = 'congestion'
        reason = (f'{s.peak_failure_ratio * 100:.0f}% من الأعطال في الذروة، '
                  f'حمل البرج {s.tower_load * 100:.0f}%، و{s.neighbors_degraded_pct:.0f}% من جيرانه يعانون')
    elif s.rsrp_dbm > -100 and s.device_age_years >= 5 and s.neighbors_degraded_pct < 15:
        cause = 'device'
        reason = f'إشارة جيدة وجهاز عمره {s.device_age_years:.1f} سنوات بينما جيرانه بخير'
    else:
        cause = 'manual_review'
        reason = 'المؤشرات لا تطابق بصمة واضحة'
    return Diagnosis(cause, CAUSES_AR[cause], reason)
