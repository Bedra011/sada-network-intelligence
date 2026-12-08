import numpy as np
from fastapi import APIRouter

from models.constants import CAUSE_AR, N_CAUSES
from models.diagnose import LineStats, diagnose

from .. import state
from ..schemas import DiagnosisOut, LineStatsIn

router = APIRouter(prefix='/api/diagnostics', tags=['diagnostics'])


@router.get('/summary')
def summary():
    a = state.analysis()
    visible = sorted((x for x in state.areas() if not x['suppressed']), key=lambda x: -x['flagged'])[:12]
    matrix = [{'area': x['name'], 'counts': x['causeCounts']} for x in visible]
    flagged = a.sada_flag
    counts = np.bincount(a.cause[flagged], minlength=N_CAUSES + 1)
    confidence = a.cause_proba[flagged].max(1)
    return {
        'method': a.diag_method,
        'accuracy': a.kpi.get('diagAcc'),
        'causes': CAUSE_AR[:N_CAUSES],
        'counts': counts[:N_CAUSES].tolist(),
        'manualReview': int(counts[N_CAUSES]),
        'byArea': matrix,
        'importance': a.feature_importance,
        'avgConfidence': round(float(confidence.mean()) * 100, 1) if len(confidence) else None,
    }


@router.post('/analyze', response_model=DiagnosisOut)
def analyze_line(stats: LineStatsIn):
    result = diagnose(LineStats(**stats.model_dump()))
    return DiagnosisOut(cause=result.cause, cause_ar=result.cause_ar, reason=result.reason)
