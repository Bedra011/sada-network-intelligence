import numpy as np
from fastapi import APIRouter

from models.constants import CAUSE_AR as CAUSE_NAME

from .. import state

router = APIRouter(prefix='/api', tags=['dashboard'])

HIGH_PRIORITY = 60


@router.get('/kpis')
def kpis():
    return state.analysis().kpi


@router.get('/dashboard/summary')
def summary():
    ctx = state.context()
    visible = [x for x in ctx.areas if not x['suppressed']]
    high = [x for x in visible if x['priority'] >= HIGH_PRIORITY]
    return {
        'totalSites': int(len(ctx.sites)),
        'simulatedSites': ctx.analysis.n_towers,
        'monitoredAreas': len(visible),
        'suppressedAreas': len(ctx.areas) - len(visible),
        'areasRequiringReview': len(high),
        'highPrioritySignals': len(high),
        'networkQualityIndex': ctx.analysis.kpi['avgScore'],
        'generatedAt': ctx.generated_at,
        'infrastructureUpdatedAt': ctx.infrastructure_updated_at,
        'dataKind': 'simulated' if ctx.source == 'demo' else 'real',
    }


@router.get('/insights')
def insights():
    ctx = state.context()
    a = ctx.analysis
    k = a.kpi
    visible = sorted((x for x in ctx.areas if not x['suppressed']), key=lambda x: -x['priority'])
    counts = np.array(k['causeCounts'])
    top_c = int(counts.argmax())
    worst_hour = int(a.series[a.silent].mean(0).argmin())
    items = [
        f'تم رصد {k["silent"]} عميلاً متضرراً لم يقدّم أي شكوى، موزعين على {len([x for x in visible if x["silent"] > 0])} خلية تحليل.',
        f'أعلى الخلايا أولوية: {visible[0]["name"]} ({visible[0]["silent"]} صامت، متوسط التجربة {visible[0]["avgScore"]}).' if visible else '',
        f'أسوأ تجربة لهذه المجموعة عند الساعة {worst_hour}:00، والسبب الأكثر شيوعاً: {CAUSE_NAME[top_c]} ({int(counts[top_c])} حالة).',
        f'المحسّن يحقق صافي قيمة {k["netOpt"]:,} ريال، مقابل {k["netUniform"]:,} ريال لو عُوّض كل متضرر بمبلغ موحّد (25 ريال).',
    ]
    if 'sadaSilent' in k:
        items.insert(2, f'النظام التقليدي يلتقط {k["tradSilent"]:.0f}% من المتضررين الصامتين، بينما يلتقط «صدى» {k["sadaSilent"]:.0f}% (بيانات محاكاة).')
    return {'items': [i for i in items if i]}


@router.get('/dashboard/hourly')
def hourly():
    a = state.analysis()
    group = a.series[a.silent].mean(0)
    return {
        'hours': list(range(24)),
        'silentScore': np.round(group, 1).tolist(),
        'allScore': np.round(a.series.mean(0), 1).tolist(),
        'loadCurve': np.round(a.peak_curve, 3).tolist(),
        'worstHour': int(group.argmin()),
    }


@router.get('/dashboard/comparison')
def comparison():
    k = state.analysis().kpi
    keys = ['tradDetectedAll', 'sadaDetectedAll', 'tradPrecision', 'sadaPrecision', 'tradSilent', 'sadaSilent']
    return {key: k.get(key) for key in keys}

