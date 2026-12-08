import numpy as np
from fastapi import APIRouter

from models.constants import CAUSE_AR, TIERS

from .. import state

router = APIRouter(prefix='/api/predictions', tags=['predictions'])


@router.get('/churn')
def churn():
    a = state.analysis()
    edges = [0, 40, 55, 70, 85, 101]
    buckets = []
    for lo, hi in zip(edges[:-1], edges[1:]):
        mask = (a.score >= lo) & (a.score < hi)
        buckets.append({
            'range': f'{lo}–{min(hi, 100)}',
            'customers': int(mask.sum()),
            'avgChurn': round(float(a.churn_p[mask].mean() * 100), 1) if mask.any() else 0.0,
        })
    at_risk = sorted((x for x in state.areas() if not x['suppressed']), key=lambda x: -x['avgChurn'])[:10]
    return {
        'auc': a.kpi['aucChurn'],
        'overallChurn': a.kpi['overallChurn'],
        'silentChurn': a.kpi['silentChurn'],
        'buckets': buckets,
        'topAtRiskAreas': [{'id': x['id'], 'name': x['name'], 'customers': x['customers'], 'avgScore': x['avgScore'], 'avgChurn': x['avgChurn'], 'silent': x['silent'], 'topCauseName': x['topCauseName'], 'confidence': x['confidence']} for x in at_risk],
    }


@router.get('/economics')
def economics():
    a = state.analysis()
    k = a.kpi
    tier_counts = [int(((a.tier_idx == t) & a.treat).sum()) for t in range(len(TIERS))]
    return {
        'optimizer': {'net': k['netOpt'], 'compensation': k['compOpt'], 'retained': k['retained'], 'treated': k['treated']},
        'uniform': {'net': k['netUniform'], 'compensation': k['compUniform'], 'retained': k['retainedUniform'], 'treated': k['sadaFlagged']},
        'compSavingPct': k['compSavingPct'],
        'tiers': [{'amount': int(t), 'customers': c} for t, c in zip(TIERS, tier_counts)],
        'causeCounts': [{'cause': CAUSE_AR[i], 'count': c} for i, c in enumerate(k['causeCounts'][:4])],
    }
